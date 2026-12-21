import type { JSX } from "@solidjs/web";
import { children, Show } from "solid-js";

import type { FetchState } from "./fetch";
import { formatTime } from "./time";

interface PageBarProps {
  readonly top?: JSX.Element;
  readonly fetched: Pick<FetchState<unknown>, "loading" | "updatedAt">;
  readonly end: JSX.Element;
  readonly children: JSX.Element;
}

export default function PageBar(props: PageBarProps) {
  const top = children(() => props.top);
  return (
    <div
      class={[
        "relative z-20 shrink-0 bg-surface px-4 shadow-(--raised)",
        { "pt-3.5 max-md:pt-2.5": !!top() },
      ]}
    >
      {top()}
      <div
        class={[
          "flex min-h-7 flex-wrap items-center gap-x-2 gap-y-2 text-muted md:gap-x-3",
          { "pt-3 pb-2.5 max-md:pt-2": !!top(), "py-2.5": !top() },
        ]}
      >
        {props.children}
        <span aria-live="polite" class="ml-auto">
          {props.fetched.loading() ? "Loading…" : ""}
        </span>
        <Show when={props.fetched.updatedAt()}>
          {(updatedAt) => <span class="max-md:hidden">Updated {formatTime(updatedAt())}</span>}
        </Show>
        {props.end}
      </div>
    </div>
  );
}
