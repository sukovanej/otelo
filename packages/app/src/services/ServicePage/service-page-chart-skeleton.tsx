import { ChartSkeleton, Panel } from "@otelo/viz";

interface ServicePageChartSkeletonProps {
  readonly title: string;
  readonly description: string;
}

export default function ServicePageChartSkeleton(props: ServicePageChartSkeletonProps) {
  return (
    <Panel title={props.title} description={props.description}>
      <div class="flex h-48 flex-col">
        <ChartSkeleton />
      </div>
    </Panel>
  );
}
