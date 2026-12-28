import { For } from "solid-js";

import { Stat, type Unit } from "@otelo/viz";

import ServicePageChartSkeleton from "./service-page-chart-skeleton";
import { OVERVIEW_PANELS } from "./service-page-overview-panels";

const STATS: ReadonlyArray<EmptyStat> = [
  { label: "Requests", unit: "count" },
  { label: "Error rate", unit: "ratio" },
  { label: "P50 latency", unit: "duration" },
  { label: "P95 latency", unit: "duration" },
  { label: "P99 latency", unit: "duration" },
  { label: "Logs", unit: "count" },
];

interface EmptyStat {
  readonly label: string;
  readonly unit: Unit;
}

export default function ServicePageOverviewSkeleton() {
  return (
    <>
      <div class="grid grid-cols-[repeat(auto-fit,minmax(150px,1fr))] gap-3">
        <For each={STATS}>
          {(stat) => <Stat label={stat.label} value={undefined} unit={stat.unit} />}
        </For>
      </div>
      <div class="grid grid-cols-1 gap-4 xl:grid-cols-2">
        <For each={Object.values(OVERVIEW_PANELS)}>
          {(panel) => (
            <ServicePageChartSkeleton title={panel.title} description={panel.description} />
          )}
        </For>
      </div>
    </>
  );
}
