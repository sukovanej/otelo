import type { JSX } from "@solidjs/web";
import { For } from "solid-js";

import { pickDefaultColor, toCssColor } from "../color";
import type { ChartKind, TimeSeries } from "../series";

const KEY_CLASSES: Record<ChartKind, string> = {
  bar: "size-2.5 rounded-[3px]",
  line: "h-0.5 w-3 rounded-full",
  area: "h-0.5 w-3 rounded-full",
};

interface ChartPanelLegendProps {
  readonly series: ReadonlyArray<TimeSeries>;
  readonly kind: ChartKind;
  readonly isolatedIndex: number | undefined;
  readonly drawLabel: (index: number) => JSX.Element;
  readonly onIsolate: (index: number | undefined) => void;
}

export default function ChartPanelLegend(props: ChartPanelLegendProps) {
  return (
    <ul class="m-0 flex list-none flex-col p-0 text-xs text-muted @max-[30rem]/panel:flex-row @max-[30rem]/panel:flex-wrap @max-[30rem]/panel:gap-x-1">
      <For each={props.series} keyed={(series) => series.label}>
        {(series, index) => {
          const cssColor = () => toCssColor(series().color ?? pickDefaultColor(index()));
          const isIsolated = () => props.isolatedIndex === index();
          return (
            <li>
              <button
                type="button"
                class={[
                  "flex w-full min-w-0 cursor-pointer items-center gap-1.5 rounded px-1.5 py-0.5 text-left whitespace-nowrap hover:bg-hover hover:text-ink @max-[30rem]/panel:w-auto",
                  { "opacity-40": props.isolatedIndex !== undefined && !isIsolated() },
                ]}
                aria-pressed={isIsolated() ? "true" : "false"}
                title={isIsolated() ? "Show every series" : `Show ${series().label} alone`}
                onClick={() => props.onIsolate(isIsolated() ? undefined : index())}
              >
                <span
                  class={[KEY_CLASSES[props.kind], "shrink-0"]}
                  style={{ background: cssColor() }}
                />
                <span class="flex min-w-0 truncate">{props.drawLabel(index())}</span>
              </button>
            </li>
          );
        }}
      </For>
    </ul>
  );
}
