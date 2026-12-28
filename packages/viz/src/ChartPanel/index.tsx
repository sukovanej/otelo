import type { JSX } from "@solidjs/web";
import { createMemo, createSignal, Show } from "solid-js";

import Panel from "../Panel";
import type { ChartKind, TimeFrame, TimeSeries } from "../series";
import TimeChart from "../TimeChart";
import type { Unit } from "../units";
import ChartPanelLegend from "./chart-panel-legend";

interface ChartPanelProps<S extends TimeSeries> {
  readonly title: string;
  readonly description: JSX.Element;
  readonly frame: TimeFrame;
  readonly series: ReadonlyArray<S>;
  readonly kind: ChartKind;
  readonly unit: Unit;
  readonly loading: boolean;
  readonly emptyMessage?: string | undefined;
  readonly actions?: JSX.Element;
  readonly fill?: boolean;
  readonly singleLineHeader?: boolean;
  readonly actionsOnHover?: boolean;
  readonly drawSeriesLabel?: (series: S) => JSX.Element;
  readonly onZoom: (startMs: number, endMs: number) => void;
}

export default function ChartPanel<S extends TimeSeries>(props: ChartPanelProps<S>) {
  const [isolatedLabel, setIsolatedLabel] = createSignal<string>();
  const isolatedIndex = createMemo(() => {
    const index = props.series.findIndex((series) => series.label === isolatedLabel());
    return index === -1 ? undefined : index;
  });
  const isolateSeries = (index: number | undefined) =>
    setIsolatedLabel(index === undefined ? undefined : props.series[index]?.label);
  const drawSeriesLabelAt = (index: number): JSX.Element => {
    const series = props.series[index];
    if (!series) return undefined;
    return props.drawSeriesLabel ? props.drawSeriesLabel(series) : series.label;
  };
  return (
    <Panel
      title={props.title}
      description={props.description}
      fill={props.fill}
      singleLineHeader={props.singleLineHeader}
      actionsOnHover={props.actionsOnHover}
      actions={props.actions}
      loading={props.loading}
    >
      <div
        class={[
          "flex gap-3 pt-3 @max-[30rem]/panel:flex-col-reverse @max-[30rem]/panel:gap-1.5",
          { "min-h-0 flex-1": props.fill },
        ]}
      >
        <Show when={props.series.length > 1}>
          <div class="-ml-1.5 w-max max-w-[30%] shrink-0 overflow-y-auto @max-[30rem]/panel:-mx-1.5 @max-[30rem]/panel:max-h-16 @max-[30rem]/panel:w-auto @max-[30rem]/panel:max-w-none">
            <ChartPanelLegend
              series={props.series}
              kind={props.kind}
              isolatedIndex={isolatedIndex()}
              drawLabel={drawSeriesLabelAt}
              onIsolate={isolateSeries}
            />
          </div>
        </Show>
        <div class={["min-w-0 flex-1", { "flex min-h-0 flex-col": props.fill }]}>
          <TimeChart
            label={props.title}
            frame={props.frame}
            series={props.series}
            kind={props.kind}
            unit={props.unit}
            isolatedIndex={isolatedIndex()}
            drawLabel={drawSeriesLabelAt}
            loading={props.loading}
            emptyMessage={props.emptyMessage}
            height={props.fill ? "fill" : "fixed"}
            onZoom={props.onZoom}
          />
        </div>
      </div>
    </Panel>
  );
}
