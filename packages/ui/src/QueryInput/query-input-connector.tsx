import { For } from "solid-js";

import { cx } from "../classes";
import { pickPieceClass, type QueryToken, splitIntoPieces } from "../highlight";

interface QueryInputConnectorProps {
  readonly text: string;
  readonly tokens: ReadonlyArray<QueryToken>;
  readonly onEdit: (token: QueryToken | undefined) => void;
}

export default function QueryInputConnector(props: QueryInputConnectorProps) {
  return (
    <button
      type="button"
      tabindex={-1}
      aria-label={`Edit ${props.text}`}
      class="max-w-full cursor-text truncate rounded-[5px] px-0.5 leading-6.5 whitespace-pre select-none hover:bg-hover pointer-coarse:leading-8"
      onClick={() => props.onEdit(undefined)}
    >
      <For each={splitIntoPieces(props.text, props.tokens)} keyed={false}>
        {(piece) => (
          <span
            class={cx(
              pickPieceClass(piece()),
              piece().token?.kind === "keyword" && "text-[0.85em] font-medium uppercase",
            )}
            onClick={(e) => {
              e.stopPropagation();
              props.onEdit(piece().token);
            }}
          >
            {piece().text}
          </span>
        )}
      </For>
    </button>
  );
}
