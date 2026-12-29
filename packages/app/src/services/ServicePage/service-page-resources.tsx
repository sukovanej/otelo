import { createMemo, For, Match, Show, Switch, useContext } from "solid-js";

import { Callout, EmptyMessage } from "@otelo/ui";
import { ChartPanel, Panel } from "@otelo/viz";

import { ApiContext } from "../../api";
import FetchErrorBoundary from "../../FetchErrorBoundary";
import { createRangeFetch, type RangeState } from "../range";
import { getServiceResources, RESOURCE_METRIC_NAMES, toResourceCharts } from "../resources";
import ServicePageChartSkeleton from "./service-page-chart-skeleton";

const CPU_PANEL = {
  title: "CPU",
  description: "The CPU time of its processes as a share of one core",
} as const;

const MEMORY_PANEL = {
  title: "Memory",
  description: "The memory of its processes, and on Linux of its cgroup with the page cache",
} as const;

interface ServicePageResourcesProps {
  readonly service: string;
  readonly range: RangeState;
  readonly onZoom: (start: number, end: number) => void;
}

export default function ServicePageResources(props: ServicePageResourcesProps) {
  const api = useContext(ApiContext);
  const fetchedResources = createRangeFetch(
    props.range,
    "resources",
    () => ({ service: props.service }),
    (query, signal) => getServiceResources(api, query, signal),
  );
  const charts = createMemo(() => {
    const answer = fetchedResources.data();
    return answer?.service === props.service ? toResourceCharts(answer) : undefined;
  });
  const shownCharts = () => {
    const resourceCharts = charts();
    return resourceCharts?.state === "shown" ? resourceCharts : undefined;
  };

  return (
    <>
      <Show when={fetchedResources.errorMessage()}>
        {(errorMessage) => <Callout tone="error">{errorMessage()}</Callout>}
      </Show>
      <FetchErrorBoundary>
        <Switch>
          <Match when={fetchedResources.errorMessage() === undefined && charts() === undefined}>
            <div class="grid grid-cols-1 gap-4 xl:grid-cols-2">
              <For each={[CPU_PANEL, MEMORY_PANEL]}>
                {(panel) => (
                  <ServicePageChartSkeleton title={panel.title} description={panel.description} />
                )}
              </For>
            </div>
          </Match>
          <Match when={charts()?.state === "missing"}>
            <Panel title="CPU and memory" description="From the host collector">
              <EmptyMessage>
                The host collector sent no{" "}
                <span class="font-mono">{RESOURCE_METRIC_NAMES.cpuTime}</span>,{" "}
                <span class="font-mono">{RESOURCE_METRIC_NAMES.memory}</span>, or{" "}
                <span class="font-mono">{RESOURCE_METRIC_NAMES.cgroupMemory}</span> of{" "}
                {props.service} in this range. It names them after the systemd unit, so a service
                whose unit has another name has none. A daemon on macOS sends none.
              </EmptyMessage>
            </Panel>
          </Match>
          <Match when={shownCharts()}>
            {(shown) => (
              <div class="grid grid-cols-1 gap-4 xl:grid-cols-2">
                <ChartPanel
                  title={CPU_PANEL.title}
                  description={CPU_PANEL.description}
                  kind="area"
                  unit="ratio"
                  frame={shown().frame}
                  series={shown().cpuSeries}
                  loading={fetchedResources.loading()}
                  onZoom={props.onZoom}
                  emptyMessage="No CPU time in this range"
                />
                <ChartPanel
                  title={MEMORY_PANEL.title}
                  description={MEMORY_PANEL.description}
                  kind="line"
                  unit="bytes"
                  frame={shown().frame}
                  series={shown().memorySeries}
                  loading={fetchedResources.loading()}
                  onZoom={props.onZoom}
                  emptyMessage="No memory in this range"
                />
              </div>
            )}
          </Match>
        </Switch>
      </FetchErrorBoundary>
    </>
  );
}
