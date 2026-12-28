import { captureArtifact } from "@solidjs/diagnostics";
import { focusManager } from "@tanstack/solid-query";
import { expect, test } from "vitest";
import { page, userEvent } from "vitest/browser";

import type { Api, DashboardDefinition, MetricSeries, Widget } from "@otelo/api";
import { createHeldAnswers, expectNoReactivityMistakes, type HeldAnswers } from "@otelo/testing";

import { reloadShownQueriesOnFocus } from "../src/fetch";
import { createFakeApi } from "./fake-api";
import { toEmptyMetricSeries } from "./fixtures";
import { mountApp } from "./mount";

const HOSTS_DEFINITION: DashboardDefinition = {
  name: "Hosts",
  description: "",
  widgets: [toValueWidget("cpu", 0), toValueWidget("memory", 6)],
};

interface HostSeries {
  readonly cpu: HeldAnswers<MetricSeries>;
  readonly memory: HeldAnswers<MetricSeries>;
}

interface ShownWidget {
  readonly text: string;
  readonly loading: boolean;
}

test("each widget shows its answer to a new range while the others load", async () => {
  const series = createHostSeries();

  const { artifact } = await captureArtifact(async () => {
    mountApp(createHostsApi(series), "/dashboards/1");
    await expectWidget("cpu", { text: "1B", loading: false });
    await expectWidget("memory", { text: "2B", loading: false });

    await userEvent.click(page.getByRole("button", { name: /^Earlier by/ }));
    await expectWidget("cpu", { text: "1B", loading: true });
    await expectWidget("memory", { text: "2B", loading: true });

    series.cpu.releaseAll(toConstantSeries("cpu", 3));
    await expectWidget("cpu", { text: "3B", loading: false });
    await expectWidget("memory", { text: "2B", loading: true });

    series.memory.releaseAll(toConstantSeries("memory", 4));
    await expectWidget("memory", { text: "4B", loading: false });
  });

  expectNoReactivityMistakes(artifact);
});

test("each widget shows its answer to a range it showed before while the others load", async () => {
  const series = createHostSeries();

  const { artifact } = await captureArtifact(async () => {
    mountApp(createHostsApi(series), "/dashboards/1");
    await expectWidget("cpu", { text: "1B", loading: false });
    await expectWidget("memory", { text: "2B", loading: false });

    await userEvent.click(page.getByRole("button", { name: /^Earlier by/ }));
    await expect.poll(() => countHeld(series)).toBe(2);
    series.cpu.releaseAll(toConstantSeries("cpu", 3));
    series.memory.releaseAll(toConstantSeries("memory", 4));
    await expectWidget("cpu", { text: "3B", loading: false });
    await expectWidget("memory", { text: "4B", loading: false });

    await userEvent.click(page.getByRole("button", { name: "Now" }));
    await expect.poll(() => countHeld(series)).toBe(4);
    series.cpu.releaseAll(toConstantSeries("cpu", 5));
    await expectWidget("cpu", { text: "5B", loading: false });
    await expectWidget("memory", { text: "4B", loading: true });

    series.memory.releaseAll(toConstantSeries("memory", 6));
    await expectWidget("memory", { text: "6B", loading: false });
  });

  expectNoReactivityMistakes(artifact);
});

test("a widget whose request fails for a new range shows the error while the others load", async () => {
  const series = createHostSeries();

  const { artifact } = await captureArtifact(async () => {
    mountApp(createHostsApi(series), "/dashboards/1");
    await expectWidget("cpu", { text: "1B", loading: false });
    await expectWidget("memory", { text: "2B", loading: false });

    await userEvent.click(page.getByRole("button", { name: /^Earlier by/ }));
    await expectWidget("cpu", { text: "1B", loading: true });
    series.cpu.held[0]?.reject(new Error("The daemon is busy"));
    await expectWidget("cpu", { text: "The daemon is busy", loading: false });
    await expectWidget("memory", { text: "2B", loading: true });

    await userEvent.click(page.getByRole("button", { name: /^Earlier by/ }));
    await expect.poll(() => series.cpu.held.length).toBe(2);
    series.cpu.releaseAll(toConstantSeries("cpu", 3));
    await expectWidget("cpu", { text: "3B", loading: false });

    series.memory.releaseAll(toConstantSeries("memory", 4));
    await expectWidget("memory", { text: "4B", loading: false });
  });

  expectNoReactivityMistakes(artifact);
});

test("each widget shows its reloaded answer when the page gets the focus back", async () => {
  const series = createHostSeries();

  const { artifact } = await captureArtifact(async () => {
    const { queryClient } = mountApp(createHostsApi(series), "/dashboards/1");
    reloadShownQueriesOnFocus(queryClient);
    await expectWidget("cpu", { text: "1B", loading: false });
    await expectWidget("memory", { text: "2B", loading: false });

    focusManager.onFocus();
    await expectWidget("cpu", { text: "1B", loading: true });
    await expectWidget("memory", { text: "2B", loading: true });

    series.cpu.releaseAll(toConstantSeries("cpu", 3));
    await expectWidget("cpu", { text: "3B", loading: false });
    await expectWidget("memory", { text: "2B", loading: true });

    series.memory.releaseAll(toConstantSeries("memory", 4));
    await expectWidget("memory", { text: "4B", loading: false });
  });

  expectNoReactivityMistakes(artifact);
});

function createHostSeries(): HostSeries {
  return {
    cpu: createHeldAnswers(toConstantSeries("cpu", 1)),
    memory: createHeldAnswers(toConstantSeries("memory", 2)),
  };
}

function countHeld(series: HostSeries): number {
  return series.cpu.held.length + series.memory.held.length;
}

function createHostsApi(series: HostSeries): Api {
  return createFakeApi({
    getDashboard: () =>
      Promise.resolve({
        id: 1,
        created_at: "2026-10-01T00:00:00Z",
        updated_at: "2026-10-01T00:00:00Z",
        definition: HOSTS_DEFINITION,
      }),
    getMetricSeries: (name, _query, signal) =>
      (name === "cpu" ? series.cpu : series.memory).answer(signal),
  });
}

async function expectWidget(title: string, widget: ShownWidget) {
  await expect.poll(() => readWidget(title)).toEqual(widget);
}

function readWidget(title: string): ShownWidget | undefined {
  const heading = page.getByRole("heading", { name: title, exact: true }).query();
  const panel = heading?.closest("section");
  if (!panel) return undefined;
  return {
    text: (panel.lastElementChild?.textContent ?? "").replaceAll(/\s+/g, " ").trim(),
    loading: panel.getAttribute("aria-busy") === "true",
  };
}

function toValueWidget(metric: string, column: number): Widget {
  return {
    title: metric,
    layout: { column, row: 0, width: 6, height: 6 },
    display: {
      kind: "value",
      query: { signal: "metrics", name: metric, filter: "", aggregation: "avg" },
    },
  };
}

function toConstantSeries(name: string, value: number): MetricSeries {
  return {
    ...toEmptyMetricSeries(name),
    groups: [
      {
        kind: "gauge",
        unit: "By",
        key: { type: "series", service: "api", attributes: {}, resource: {} },
        buckets: [
          {
            start_at: "2026-10-01T09:00:00Z",
            count: 1,
            min: value,
            max: value,
            avg: value,
            last: value,
            change: { kind: "none" },
          },
        ],
      },
    ],
  };
}
