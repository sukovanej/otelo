import { For } from "solid-js";

import { CloseIcon } from "@otelo/icons";

import { cx } from "../classes";
import { pickPieceClass, type QueryToken, splitIntoBoxParts } from "../highlight";

interface QueryInputBoxProps {
  readonly text: string;
  readonly tokens: ReadonlyArray<QueryToken>;
  readonly onEdit: (token: QueryToken | undefined) => void;
  readonly onRemove: () => void;
  readonly onPointToken: (token: QueryToken, element: HTMLElement) => void;
  readonly onPointerLeave: () => void;
}

// The keyboard reaches a box with the arrow keys of the text field, so Tab passes over it.
export default function QueryInputBox(props: QueryInputBoxProps) {
  return (
    <span
      onPointerLeave={() => props.onPointerLeave()}
      class="group inline-flex h-6.5 max-w-full min-w-0 items-stretch overflow-hidden rounded-[5px] border border-line bg-subtle transition-colors select-none hover:border-line-focus hover:bg-surface pointer-coarse:h-8"
    >
      <button
        type="button"
        tabindex={-1}
        aria-label={`Edit ${props.text}`}
        class="flex min-w-0 cursor-text items-center overflow-hidden pl-2 whitespace-pre"
        onClick={() => props.onEdit(undefined)}
      >
        <For each={splitIntoBoxParts(props.text, props.tokens)} keyed={false}>
          {(part) => (
            <span
              class={cx(
                pickPieceClass(part()),
                "max-w-80 truncate leading-6",
                part().spaced && "pl-[0.75ch]",
                part().token.kind !== "string" && "shrink-0",
              )}
              title={part().text.length > 40 ? part().text : undefined}
              onPointerEnter={(e) => props.onPointToken(part().token, e.currentTarget)}
              onClick={(e) => {
                e.stopPropagation();
                props.onEdit(part().token);
              }}
            >
              {part().text}
            </span>
          )}
        </For>
      </button>
      <button
        type="button"
        tabindex={-1}
        aria-label={`Remove ${props.text}`}
        title="Remove"
        class="flex shrink-0 cursor-pointer items-center px-1.5 text-muted opacity-50 group-hover:opacity-100 hover:bg-error-soft hover:text-error pointer-coarse:px-2.5"
        onClick={() => props.onRemove()}
      >
        <CloseIcon size={10} />
      </button>
    </span>
  );
}
