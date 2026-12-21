import type { TimeFrame, TimeSeries } from "./series";
import TimeChart from "./TimeChart";

interface VolumeChartProps {
  readonly label: string;
  readonly frame: TimeFrame;
  readonly series: ReadonlyArray<TimeSeries>;
  readonly loading: boolean;
  readonly emptyMessage: string;
  readonly onZoom: (startMs: number, endMs: number) => void;
}

export default function VolumeChart(props: VolumeChartProps) {
  return (
    <div class="flex h-14 flex-col md:h-24">
      <TimeChart
        label={props.label}
        frame={props.frame}
        series={props.series}
        kind="bar"
        unit="count"
        isolatedIndex={undefined}
        drawLabel={(index) => props.series[index]?.label}
        loading={props.loading}
        emptyMessage={props.emptyMessage}
        height="fill"
        onZoom={props.onZoom}
      />
    </div>
  );
}
