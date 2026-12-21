import { Show } from "solid-js";

import { Sparkline, Value } from "@otelo/viz";

import type { MeasuredQuery } from "../measure";

interface DashboardWidgetValueProps {
  readonly measured: MeasuredQuery;
}

export default function DashboardWidgetValue(props: DashboardWidgetValueProps) {
  const group = () => props.measured.groups[0];
  return (
    <div class="@container flex min-h-0 flex-1 flex-col items-center justify-center gap-3 [container-type:size]">
      <div class="text-[26px] leading-none @[13rem]:text-[40px] [@container(height<6rem)]:text-[30px]">
        <Value value={group()?.total} unit={props.measured.unit} />
      </div>
      <Show when={group()}>
        {(shownGroup) => (
          <div class="[@container(height<6rem)]:hidden">
            <Sparkline
              kind="line"
              values={shownGroup().values}
              color={shownGroup().color ?? "series-1"}
              width={120}
              height={28}
            />
          </div>
        )}
      </Show>
    </div>
  );
}
