import { Errored, Show } from "solid-js";

import { type TimeFrame, type TimeSeries, VolumeChart } from "@otelo/viz";

import type { RangeState } from "./services/range";

export type VolumeRange = Pick<RangeState, "since" | "until" | "live" | "setRange">;

export interface Volume {
  readonly frame: TimeFrame;
  readonly series: ReadonlyArray<TimeSeries>;
}

interface ListVolumeProps {
  readonly label: string;
  readonly emptyMessage: string;
  readonly volume: Volume | undefined;
  readonly loading: boolean;
  readonly range: VolumeRange;
}

export default function ListVolume(props: ListVolumeProps) {
  const zoomRangeTo = (startMs: number, endMs: number) =>
    props.range.setRange(new Date(startMs).toISOString(), new Date(endMs).toISOString());
  return (
    <div class="mx-4 mt-3 flex h-14 shrink-0 flex-col md:h-24">
      <Errored fallback={null}>
        <Show when={props.volume}>
          {(volume) => (
            <VolumeChart
              label={props.label}
              frame={volume().frame}
              series={volume().series}
              loading={props.loading}
              emptyMessage={props.emptyMessage}
              onZoom={zoomRangeTo}
            />
          )}
        </Show>
      </Errored>
    </div>
  );
}
