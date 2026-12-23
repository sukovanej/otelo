import { For, Show } from "solid-js";

import type { QueryToken } from "../highlight";
import type { QuerySegment } from "../query-split";
import QueryInputBox from "./query-input-box";
import QueryInputConnector from "./query-input-connector";

interface QueryInputSegmentsProps {
  readonly segments: ReadonlyArray<QuerySegment>;
  readonly highlight: (query: string) => QueryToken[];
  readonly onEdit: (segment: QuerySegment, token: QueryToken | undefined) => void;
  readonly onRemove: (segment: QuerySegment) => void;
  readonly onPointToken: (text: string, token: QueryToken, element: HTMLElement) => void;
  readonly onPointerLeave: () => void;
}

export default function QueryInputSegments(props: QueryInputSegmentsProps) {
  return (
    <For
      each={props.segments}
      keyed={(segment) => `${segment.kind} ${segment.start} ${segment.text}`}
    >
      {(segment) => (
        <Show
          when={segment().kind === "expression"}
          fallback={
            <QueryInputConnector
              text={segment().text}
              tokens={props.highlight(segment().text)}
              onEdit={(token) => props.onEdit(segment(), token)}
            />
          }
        >
          <QueryInputBox
            text={segment().text}
            tokens={props.highlight(segment().text)}
            onEdit={(token) => props.onEdit(segment(), token)}
            onRemove={() => props.onRemove(segment())}
            onPointToken={(token, element) => props.onPointToken(segment().text, token, element)}
            onPointerLeave={props.onPointerLeave}
          />
        </Show>
      )}
    </For>
  );
}
