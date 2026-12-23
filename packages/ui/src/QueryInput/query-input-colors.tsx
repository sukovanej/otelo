import { For, Show } from "solid-js";

import { cx } from "../classes";
import { type Piece, pickPieceClass } from "../highlight";

interface QueryInputColorsProps {
  readonly class: string;
  readonly pieces: ReadonlyArray<Piece>;
  readonly outlined: boolean;
  readonly scrollLeft: number;
  readonly ref: (pieceElements: HTMLDivElement) => void;
}

// Its text gives the text field under it the width. The outline leaves as much room around the
// text as QueryInputBox does.
export default function QueryInputColors(props: QueryInputColorsProps) {
  return (
    <div
      aria-hidden="true"
      class={cx(props.class, "pointer-events-none relative -mx-2.25 overflow-hidden px-2.25")}
    >
      <div
        class="relative h-full w-max"
        style={{ transform: `translateX(${-props.scrollLeft}px)` }}
      >
        <Show when={props.outlined}>
          <span class="absolute inset-y-0 -right-1.75 -left-2.25 rounded-[5px] border border-accent/60" />
        </Show>
        <div ref={props.ref} class="pr-0.5 whitespace-pre">
          <For each={props.pieces} keyed={false}>
            {(piece) => <span class={pickPieceClass(piece())}>{piece().text}</span>}
          </For>
        </div>
      </div>
    </div>
  );
}
