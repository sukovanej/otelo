import type { JSX } from "@solidjs/web";
import { type Accessor, createSignal, Show } from "solid-js";

import { createNarrowScreenSignal } from "@otelo/ui";

import type { RangeState } from "./services/range";

export interface FilterSidebarState {
  readonly open: Accessor<boolean>;
  readonly setOpen: (open: boolean) => void;
}

export interface FilteredList extends Pick<RangeState, "since" | "until" | "live"> {
  readonly query: () => string;
  readonly shownQuery: () => string;
  readonly runQuery: (query: string) => void;
}

interface FilterSidebarProps {
  readonly sidebar: FilterSidebarState;
  readonly children: JSX.Element;
}

// Beside the list on a wide screen, and over it on a narrow one.
export default function FilterSidebar(props: FilterSidebarProps) {
  return (
    <Show when={props.sidebar.open()}>
      <div
        class="absolute inset-0 z-15 bg-[rgb(0_0_0/0.3)] md:hidden"
        onClick={() => props.sidebar.setOpen(false)}
      />
      <aside
        aria-label="Filters"
        class="flex w-60 shrink-0 flex-col gap-3 divide-y divide-line overflow-y-auto overscroll-contain border-r border-line bg-surface px-2 py-3 *:pb-3 *:last:pb-0 max-md:absolute max-md:inset-y-0 max-md:left-0 max-md:z-15 max-md:w-72 max-md:shadow-popup max-md:motion-safe:animate-drawer-in"
      >
        {props.children}
      </aside>
    </Show>
  );
}

export function createFilterSidebarState(): FilterSidebarState {
  const isNarrowScreen = createNarrowScreenSignal();
  const [open, setOpen] = createSignal(() => !isNarrowScreen());
  return { open, setOpen: (isOpen) => setOpen(isOpen) };
}
