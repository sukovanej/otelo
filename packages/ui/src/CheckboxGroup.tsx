import type { JSX } from "@solidjs/web";
import { createUniqueId, For, Show } from "solid-js";

import { CheckIcon } from "@otelo/icons";

interface CheckboxGroupProps {
  readonly label: string;
  readonly options: ReadonlyArray<string>;
  readonly checked: ReadonlyArray<string>;
  readonly emptyMessage: string;
  readonly drawOption: (option: string) => JSX.Element;
  readonly drawCount: (option: string) => JSX.Element;
  readonly pickColor: (option: string) => string;
  readonly onChange: (checked: string[]) => void;
}

export default function CheckboxGroup(props: CheckboxGroupProps) {
  const hasChecked = () => props.checked.length > 0;
  const checkOption = (option: string, isChecked: boolean) =>
    props.onChange(
      props.options.filter((known) =>
        known === option ? isChecked : props.checked.includes(known),
      ),
    );
  return (
    <div role="group" aria-label={props.label}>
      <div class="mb-1 flex h-6 items-center justify-between px-2">
        <span class="text-sm font-semibold">{props.label}</span>
        <Show when={hasChecked()}>
          <button
            type="button"
            aria-label={`Clear ${props.label}`}
            class="-mr-1 cursor-pointer rounded px-1 text-2xs text-accent hover:underline pointer-coarse:py-2"
            onClick={() => props.onChange([])}
          >
            Clear
          </button>
        </Show>
      </div>
      <For
        each={props.options}
        fallback={<div class="px-2 py-1 text-sm text-muted">{props.emptyMessage}</div>}
      >
        {(option) => {
          const nameId = createUniqueId();
          const isChecked = () => props.checked.includes(option);
          return (
            <label
              class="flex h-7.5 cursor-pointer items-center gap-2.5 rounded-md px-2 text-sm transition-colors select-none hover:bg-hover pointer-coarse:h-10"
              style={{ "--check-color": props.pickColor(option) }}
            >
              <span class="relative flex shrink-0">
                <input
                  type="checkbox"
                  aria-labelledby={nameId}
                  class="peer size-4 cursor-pointer appearance-none rounded-[5px] border-[1.5px] border-(--check-color)/45 transition-colors checked:border-(--check-color) checked:bg-(--check-color) hover:border-(--check-color)"
                  checked={isChecked()}
                  onChange={(e) => checkOption(option, e.currentTarget.checked)}
                />
                <CheckIcon
                  size={14}
                  class="pointer-events-none invisible absolute inset-px text-surface peer-checked:visible"
                />
              </span>
              <span
                id={nameId}
                class={[
                  "flex min-w-0 flex-1 items-center gap-2 transition-colors",
                  { "text-muted": hasChecked() && !isChecked(), "font-medium": isChecked() },
                ]}
              >
                {props.drawOption(option)}
              </span>
              <span class="shrink-0 text-2xs text-muted tabular-nums">
                {props.drawCount(option)}
              </span>
            </label>
          );
        }}
      </For>
    </div>
  );
}
