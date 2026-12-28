import { captureArtifact } from "@solidjs/diagnostics";
import { expect, test } from "vitest";
import { page, userEvent } from "vitest/browser";

import {
  createHeldAnswers,
  expectNoReactivityMistakes,
  movePointerTo,
  pressPointerAt,
  releasePointer,
} from "@otelo/testing";

import { createFakeApi } from "./fake-api";
import { toDashboardList, toLogCounts, toLogLine, toLogs, toServices } from "./fixtures";
import { mountApp } from "./mount";
import { expectNavigationToReach } from "./navigation";
import { expectToFillScreen, readBox, switchToPhoneScreen } from "./screen";

const ERROR_SEVERITY = 17;

const SHOWN_LOGS = toLogs([toLogLine("payment declined", "api", ERROR_SEVERITY)]);

test("a second filter click while the first one loads keeps both terms", async () => {
  const logs = createHeldAnswers(SHOWN_LOGS);
  const api = createFakeApi({ getLogs: (_query, signal) => logs.answer(signal) });

  const { artifact } = await captureArtifact(async () => {
    const { history } = mountApp(api, "/logs");
    await userEvent.click(page.getByText("payment declined"));

    await filterField("service", 'Keep lines where service = "api"');
    await filterField("level", "Drop lines where level = error");

    logs.releaseAll(SHOWN_LOGS);
    await expect.element(page.getByText("Loading…")).not.toBeInTheDocument();
    const shownQuery = new URL(history.get(), "http://otelo").searchParams.get("q");
    expect(shownQuery).toContain('service = "api"');
    expect(shownQuery).toContain("level != error");
  });

  expectNoReactivityMistakes(artifact);
});

test("the open line shows its level as a badge", async () => {
  const api = createFakeApi({ getLogs: () => Promise.resolve(SHOWN_LOGS) });

  const { artifact } = await captureArtifact(async () => {
    mountApp(api, "/logs");
    await userEvent.click(page.getByText("payment declined"));

    const levelRow = page
      .getByRole("row")
      .filter({ has: page.getByRole("rowheader", { name: "level", exact: true }) });
    await expect.element(levelRow.getByText("ERROR", { exact: true })).toHaveClass(/text-error/);
  });

  expectNoReactivityMistakes(artifact);
});

test("leaving the logs while a range change loads keeps the next pages navigating", async () => {
  const logs = createHeldAnswers(SHOWN_LOGS);
  const api = createFakeApi({
    getLogs: (_query, signal) => logs.answer(signal),
    listDashboards: () => Promise.resolve(toDashboardList(["Latency"])),
  });

  const { artifact } = await captureArtifact(async () => {
    const app = mountApp(api, "/logs");
    await expect.element(page.getByText("payment declined")).toBeInTheDocument();
    await userEvent.click(page.getByRole("button", { name: /^Earlier by/ }));
    await expect.poll(() => logs.held.length).toBe(1);

    await expectNavigationToReach(app, "Dashboards", "/dashboards");
    logs.releaseAll(SHOWN_LOGS);
    await expectNavigationToReach(app, "Logs", "/logs");
  });

  expectNoReactivityMistakes(artifact);
});

test("on a phone an open line fills the screen, and the lines come back when it closes", async () => {
  await switchToPhoneScreen();
  const api = createFakeApi({ getLogs: () => Promise.resolve(SHOWN_LOGS) });
  const lines = page.getByRole("table", { name: "Log lines" });
  const linePanel = page.getByRole("complementary", { name: "Log line" });

  const { artifact } = await captureArtifact(async () => {
    mountApp(api, "/logs");
    await expect.element(lines.getByText("payment declined")).toBeVisible();
    await expect
      .element(lines.getByRole("columnheader", { name: "Service" }))
      .not.toBeInTheDocument();

    await userEvent.click(lines.getByText("payment declined"));
    await expect.element(linePanel).toBeVisible();
    await expect.poll(() => readBox(linePanel).left).toBe(0);
    expectToFillScreen(linePanel);

    await userEvent.click(linePanel.getByRole("button", { name: "Close" }));
    await expect.element(linePanel).not.toBeInTheDocument();
    await expect.element(lines.getByText("payment declined")).toBeVisible();
  });

  expectNoReactivityMistakes(artifact);
});

test("the volume chart stacks the lines by level, and a drag across it narrows the range", async () => {
  const sentRanges: string[] = [];
  const api = createFakeApi({
    getLogs: () => Promise.resolve(SHOWN_LOGS),
    getLogCounts: (query) => {
      sentRanges.push(`${query.since} ${query.until}`);
      return Promise.resolve(
        toLogCounts({ info: [8, 6, 9, 7], debug: [2, 3, 1, 2], error: [0, 1, 4, 0] }),
      );
    },
  });
  const volumeTable = page.getByRole("table", { name: "Lines by level in each step" });
  const volumeChart = page.getByRole("group", { name: /^Lines by level in each step/ });

  const { artifact } = await captureArtifact(async () => {
    const { history } = mountApp(api, "/logs");
    await expect
      .element(volumeTable.getByRole("columnheader", { name: "INFO" }))
      .toBeInTheDocument();
    const levelHeaders = volumeTable
      .getByRole("columnheader")
      .elements()
      .map((th) => th.textContent);
    expect(levelHeaders).toEqual(["Time", "ERROR", "INFO", "DEBUG"]);
    const readBarFills = () =>
      [...volumeChart.element().querySelectorAll("path")].map((bar) => getComputedStyle(bar).fill);
    await expect.poll(() => readBarFills().length).toBeGreaterThan(0);
    expect(readBarFills()).not.toContain("rgb(0, 0, 0)");

    const chartBox = readBox(volumeChart);
    await pressPointerAt({ x: chartBox.left + chartBox.width * 0.4, y: chartBox.top + 10 });
    await movePointerTo({ x: chartBox.left + chartBox.width * 0.8, y: chartBox.top + 10 });
    await releasePointer();

    await expect
      .poll(() => new URL(history.get(), "http://otelo").searchParams.get("until"))
      .toMatch(/^2026-10-01T09:/);
    const params = new URL(history.get(), "http://otelo").searchParams;
    expect(params.get("since")).toMatch(/^2026-10-01T09:/);
    expect(Date.parse(params.get("since") ?? "")).toBeLessThan(
      Date.parse(params.get("until") ?? ""),
    );
    await expect
      .poll(() => sentRanges.at(-1))
      .toBe(`${params.get("since")} ${params.get("until")}`);
  });

  expectNoReactivityMistakes(artifact);
});

test("the volume chart shows its answer to a new range while the lines load", async () => {
  const logs = createHeldAnswers(SHOWN_LOGS);
  const counts = createHeldAnswers(toLogCounts({ info: [4] }));
  const api = createFakeApi({
    getLogs: (_query, signal) => logs.answer(signal),
    getLogCounts: (_query, signal) => counts.answer(signal),
    getServices: () => Promise.resolve(toServices(["api"])),
  });
  const volumeTable = page.getByRole("table", { name: "Lines by level in each step" });

  const { artifact } = await captureArtifact(async () => {
    mountApp(api, "/logs");
    await expect.element(page.getByText("payment declined")).toBeInTheDocument();
    await userEvent.click(page.getByRole("button", { name: /^Earlier by/ }));
    await expect.poll(() => logs.held.length).toBe(1);

    counts.releaseAll(toLogCounts({ warn: [2] }));
    await expect
      .element(volumeTable.getByRole("columnheader", { name: "WARN" }))
      .toBeInTheDocument();
    await expect.element(page.getByText("payment declined")).toBeInTheDocument();
    await expect.element(page.getByText("Loading…")).toBeInTheDocument();

    logs.releaseAll(toLogs([toLogLine("payment accepted", "api", ERROR_SEVERITY)]));
    await expect.element(page.getByText("payment accepted")).toBeInTheDocument();
  });

  expectNoReactivityMistakes(artifact);
});

test("on a phone the volume chart stays short", async () => {
  await switchToPhoneScreen();
  const api = createFakeApi({
    getLogs: () => Promise.resolve(SHOWN_LOGS),
    getLogCounts: () => Promise.resolve(toLogCounts({ warn: [3, 1, 2] })),
  });
  const volumeChart = page.getByRole("group", { name: /^Lines by level in each step/ });

  const { artifact } = await captureArtifact(async () => {
    mountApp(api, "/logs");
    await expect.element(volumeChart).toBeVisible();
    expect(readBox(volumeChart).height).toBe(56);
  });

  expectNoReactivityMistakes(artifact);
});

test("Back closes an open line, and Close takes back the entry the line added", async () => {
  await switchToPhoneScreen();
  const api = createFakeApi({ getLogs: () => Promise.resolve(SHOWN_LOGS) });
  const lines = page.getByRole("table", { name: "Log lines" });
  const linePanel = page.getByRole("complementary", { name: "Log line" });

  const { artifact } = await captureArtifact(async () => {
    const { history } = mountApp(api, "/dashboards");
    await userEvent.click(page.getByRole("navigation").getByRole("link", { name: "Logs" }));
    await userEvent.click(lines.getByText("payment declined"));
    await expect.element(linePanel).toBeVisible();

    history.back();
    await expect.element(linePanel).not.toBeInTheDocument();
    expect(history.get()).toBe("/logs");

    await userEvent.click(lines.getByText("payment declined"));
    await expect.element(linePanel).toBeVisible();
    await userEvent.click(linePanel.getByRole("button", { name: "Close" }));
    await expect.element(linePanel).not.toBeInTheDocument();
    expect(history.get()).toBe("/logs");

    history.back();
    await expect.poll(() => history.get()).toBe("/dashboards");
  });

  expectNoReactivityMistakes(artifact);
});

test("ticking levels and services builds the query, and a typed query ticks them", async () => {
  const sentQueries: Array<string | undefined> = [];
  const sentLevelCountQueries: Array<string | undefined> = [];
  const api = createFakeApi({
    getLogs: (query) => {
      sentQueries.push(query.q);
      return Promise.resolve(SHOWN_LOGS);
    },
    getServices: () => Promise.resolve(toServices(["worker", "api"])),
    getLogCounts: (query) => {
      if (query.by === "level") sentLevelCountQueries.push(query.q);
      return Promise.resolve(toLogCounts({ error: [4], warn: [1200, 300] }));
    },
  });
  const filters = page.getByRole("complementary", { name: "Filters" });
  const findCheckbox = (name: string) => filters.getByRole("checkbox", { name, exact: true });

  const { artifact } = await captureArtifact(async () => {
    mountApp(api, "/logs?q=level%20%3E%3D%20error");
    await expect.element(findCheckbox("Error")).toBeChecked();
    await expect.element(findCheckbox("Fatal")).toBeChecked();
    await expect.element(findCheckbox("Warn")).not.toBeChecked();

    const levels = filters.getByRole("group", { name: "Level" });
    await expect.element(levels.getByTitle("1,500 lines")).toHaveTextContent("1.5K");
    await expect.element(levels.getByTitle("0 lines").first()).toBeInTheDocument();
    expect(sentLevelCountQueries).toContain("");

    await userEvent.click(findCheckbox("Fatal"));
    await expect.poll(() => sentQueries.at(-1)).toBe("level = error");
    await userEvent.click(findCheckbox("Warn"));
    await expect.poll(() => sentQueries.at(-1)).toBe("level in (error, warn)");

    await userEvent.click(findCheckbox("api"));
    await userEvent.click(findCheckbox("worker"));
    await expect
      .poll(() => sentQueries.at(-1))
      .toBe('level in (error, warn) AND service in ("api", "worker")');

    await userEvent.click(filters.getByRole("button", { name: "Clear Level" }));
    await expect.poll(() => sentQueries.at(-1)).toBe('service in ("api", "worker")');
    await expect.element(findCheckbox("Warn")).not.toBeChecked();
  });

  expectNoReactivityMistakes(artifact);
});

test("on a phone the filters open over the lines, and a press beside them closes them", async () => {
  await switchToPhoneScreen();
  const api = createFakeApi({
    getLogs: () => Promise.resolve(SHOWN_LOGS),
    getServices: () => Promise.resolve(toServices(["api"])),
  });
  const filters = page.getByRole("complementary", { name: "Filters" });

  const { artifact } = await captureArtifact(async () => {
    mountApp(api, "/logs");
    await expect.element(page.getByText("payment declined")).toBeVisible();
    await expect.element(filters).not.toBeInTheDocument();

    await userEvent.click(page.getByRole("button", { name: "Filters" }));
    await expect.element(filters.getByRole("checkbox", { name: "api" })).toBeVisible();

    await expect.poll(() => readBox(filters).left).toBe(0);
    const filtersBox = readBox(filters);
    const tableHeadBox = readBox(page.getByRole("columnheader", { name: "Time" }));
    const elementOverTableHead = document.elementFromPoint(
      tableHeadBox.left + 5,
      tableHeadBox.top + 5,
    );
    expect(filters.element().contains(elementOverTableHead)).toBe(true);
    await pressPointerAt({ x: filtersBox.right + 40, y: filtersBox.top + 200 });
    await releasePointer();
    await expect.element(filters).not.toBeInTheDocument();
  });

  expectNoReactivityMistakes(artifact);
});

async function filterField(fieldName: string, buttonTitle: string) {
  await userEvent.hover(page.getByRole("rowheader", { name: fieldName, exact: true }));
  await userEvent.click(page.getByTitle(buttonTitle));
}
