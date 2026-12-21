import type { JSX } from "@solidjs/web";

import { control, cx, plain, sizes } from "./classes";

interface ToggleProps {
  readonly pressed: boolean;
  readonly onChange: (pressed: boolean) => void;
  readonly disabled?: boolean;
  readonly title?: string;
  readonly children: JSX.Element;
}

export default function Toggle(props: ToggleProps) {
  return (
    <button
      type="button"
      aria-pressed={props.pressed ? "true" : "false"}
      disabled={props.disabled}
      title={props.title}
      class={cx(
        control,
        plain,
        sizes.md,
        "group flex cursor-pointer items-center gap-2 rounded-full pr-3 pl-2.5 text-muted transition-colors select-none enabled:hover:bg-hover enabled:hover:text-ink disabled:cursor-default disabled:opacity-50 aria-pressed:border-success/40 aria-pressed:bg-success/10 aria-pressed:text-ink",
      )}
      onClick={() => props.onChange(!props.pressed)}
    >
      <span class="size-2 rounded-full bg-muted/50 group-aria-pressed:bg-success group-aria-pressed:motion-safe:animate-live-pulse" />
      {props.children}
    </button>
  );
}
