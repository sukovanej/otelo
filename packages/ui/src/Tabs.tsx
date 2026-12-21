import type { JSX } from "@solidjs/web";
import { For } from "solid-js";

export interface TabOption<T extends string> {
  readonly value: T;
  readonly label: string;
  readonly icon?: TabIcon;
}

type TabIcon = (props: TabIconProps) => JSX.Element;

interface TabIconProps {
  readonly size: number;
}

interface TabsProps<T extends string> {
  readonly options: ReadonlyArray<TabOption<T>>;
  readonly value: T;
  readonly onChange: (value: T) => void;
  readonly label: string;
}

export default function Tabs<T extends string>(props: TabsProps<T>) {
  return (
    <div
      class="flex rounded-lg border border-line bg-subtle p-0.5"
      role="tablist"
      aria-label={props.label}
    >
      <For each={props.options}>
        {(option) => (
          <button
            type="button"
            role="tab"
            aria-selected={props.value === option.value ? "true" : "false"}
            class="flex h-6 cursor-pointer items-center gap-1.5 rounded-md px-2.5 whitespace-nowrap text-muted transition-colors hover:text-ink aria-selected:bg-raised aria-selected:font-medium aria-selected:text-ink aria-selected:shadow-[0_1px_2px_rgb(0_0_0/0.12),0_0_0_1px_var(--color-line)] pointer-coarse:h-9 pointer-coarse:px-2.5"
            onClick={() => props.onChange(option.value)}
          >
            {option.icon?.({ size: 13 })}
            {option.label}
          </button>
        )}
      </For>
    </div>
  );
}
