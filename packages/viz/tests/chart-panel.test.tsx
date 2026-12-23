import { captureArtifact } from "@solidjs/diagnostics";
import { createSignal } from "solid-js";
import { expect, test } from "vitest";
import { page, userEvent } from "vitest/browser";

import { expectNoReactivityMistakes, mountView } from "@otelo/testing";

import { ChartPanel, type TimeFrame, type TimeSeries } from "../src";

const FRAME: TimeFrame = {
  bucketStartsMs: [0, 60_000, 120_000],
  stepMs: 60_000,
  startMs: 0,
  endMs: 180_000,
};

test("a reload with the same series keeps the legend and the table it drew", async () => {
  const [series, setSeries] = createSignal(readLatencySeries());
  const legendButton = page.getByRole("button", { name: "p99" });

  const { artifact } = await captureArtifact(async () => {
    mountView(() => (
      <ChartPanel
        title="Latency"
        description=""
        frame={FRAME}
        series={series()}
        kind="line"
        unit="duration"
        loading={false}
        onZoom={() => {}}
      />
    ));
    await userEvent.click(legendButton);
    const clickedButton = legendButton.element();
    const seriesHeader = page.getByRole("columnheader", { name: "p99" }).element();

    setSeries(readLatencySeries());
    await expect.element(legendButton).toHaveAttribute("aria-pressed", "true");

    expect(legendButton.element()).toBe(clickedButton);
    expect(document.activeElement).toBe(clickedButton);
    expect(page.getByRole("columnheader", { name: "p99" }).element()).toBe(seriesHeader);
  });

  expectNoReactivityMistakes(artifact);
});

test("a line stays inside the plot when the range starts and ends partway through a step", async () => {
  const frame: TimeFrame = { ...FRAME, startMs: 50_000, endMs: 125_000 };
  const chart = page.getByRole("group", { name: /^Latency/ });

  const { artifact } = await captureArtifact(async () => {
    mountView(() => (
      <ChartPanel
        title="Latency"
        description=""
        frame={frame}
        series={readLatencySeries()}
        kind="line"
        unit="duration"
        loading={false}
        onZoom={() => {}}
      />
    ));
    await expect.poll(() => chart.element().querySelectorAll("path").length).toBe(2);

    const gridLines = readBoxes(chart.element(), "line");
    const lines = readBoxes(chart.element(), "path");
    const plotLeft = Math.min(...gridLines.map((gridLine) => gridLine.left));
    const plotRight = Math.max(...gridLines.map((gridLine) => gridLine.right));
    expect(Math.min(...lines.map((line) => line.left))).toBeGreaterThanOrEqual(plotLeft);
    expect(Math.max(...lines.map((line) => line.right))).toBeLessThanOrEqual(plotRight);
  });

  expectNoReactivityMistakes(artifact);
});

function readBoxes(chart: Element, selector: string): ReadonlyArray<DOMRect> {
  return [...chart.querySelectorAll(selector)].map((element) => element.getBoundingClientRect());
}

function readLatencySeries(): ReadonlyArray<TimeSeries> {
  return [
    { label: "p50", values: [12e6, 14e6, 11e6] },
    { label: "p99", values: [80e6, 95e6, 70e6] },
  ];
}
