import type { JSX } from "@solidjs/web";
import { omit } from "solid-js";

import { control, cx, plain, type Size, sizes } from "./classes";

const VARIANT_CLASSES: Record<ButtonVariant, string> = {
  primary:
    "border-accent bg-accent font-semibold text-on-accent enabled:hover:brightness-110 enabled:active:brightness-95",
  default: `${plain} enabled:hover:bg-hover enabled:active:bg-active`,
  ghost:
    "border-transparent bg-transparent text-muted enabled:hover:bg-hover enabled:hover:text-ink enabled:active:bg-active",
  danger: "border-error bg-error font-semibold text-on-accent enabled:hover:brightness-110",
  "ghost-danger": "border-transparent bg-transparent text-error enabled:hover:bg-error-soft",
};

type ButtonVariant = "primary" | "default" | "ghost" | "danger" | "ghost-danger";

interface ButtonProps extends JSX.ButtonHTMLAttributes<HTMLButtonElement> {
  readonly variant?: ButtonVariant;
  readonly size?: Size | undefined;
  readonly class?: string | undefined;
}

export default function Button(props: ButtonProps) {
  const rest = omit(props, "variant", "size", "class", "type");
  return (
    <button
      type={props.type ?? "button"}
      class={cx(
        control,
        sizes[props.size ?? "md"],
        VARIANT_CLASSES[props.variant ?? "default"],
        "cursor-pointer transition-[background-color,filter] select-none disabled:cursor-default disabled:opacity-50",
        props.class,
      )}
      {...rest}
    />
  );
}
