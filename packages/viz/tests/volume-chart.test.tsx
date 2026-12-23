import { captureArtifact } from "@solidjs/diagnostics";
import { expect, test } from "vitest";
import { page } from "vitest/browser";

import { expectNoReactivityMistakes, mountView } from "@otelo/testing";

import { type TimeFrame, VolumeChart } from "../src";

const FRAMES: ReadonlyArray<FrameCase> = [
  { name: "ends just after a step starts", startMs: 100, endMs: 5_100 },
  { name: "starts just before a step ends", startMs: 900, endMs: 5_900 },
  { name: "ends a sliver into a step", startMs: 1, endMs: 5_001 },
];

interface FrameCase {
  readonly name: string;
  readonly startMs: number;
  readonly endMs: number;
}

test.each(FRAMES)("every bar stays inside the plot when the range $name", async (frameCase) => {
  const frame: TimeFrame = {
    bucketStartsMs: [0, 1000, 2000, 3000, 4000, 5000],
    stepMs: 1000,
    startMs: frameCase.startMs,
    endMs: frameCase.endMs,
  };
  const chart = page.getByRole("group", { name: /^Lines/ });

  const { artifact } = await captureArtifact(async () => {
    mountView(() => (
      <VolumeChart
        label="Lines"
        frame={frame}
        series={[{ label: "INFO", values: frame.bucketStartsMs.map(() => 5) }]}
        loading={false}
        emptyMessage="No lines"
        onZoom={() => {}}
      />
    ));
    await expect.poll(() => chart.element().querySelectorAll("path").length).toBe(6);

    const gridLines = readBoxes(chart.element(), "line");
    const bars = readBoxes(chart.element(), "path");
    const plotLeft = Math.min(...gridLines.map((line) => line.left));
    const plotRight = Math.max(...gridLines.map((line) => line.right));
    expect(Math.min(...bars.map((bar) => bar.left))).toBeGreaterThanOrEqual(plotLeft - 0.1);
    expect(Math.max(...bars.map((bar) => bar.right))).toBeLessThanOrEqual(plotRight + 0.1);
    expect(Math.min(...bars.map((bar) => bar.width))).toBeGreaterThan(0.9);
  });

  expectNoReactivityMistakes(artifact);
});

function readBoxes(chart: Element, selector: string): ReadonlyArray<DOMRect> {
  return [...chart.querySelectorAll(selector)].map((element) => element.getBoundingClientRect());
}
