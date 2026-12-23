import type { JSX } from "@solidjs/web";
import { Errored, latest, Show, useContext } from "solid-js";

import type { Signal } from "@otelo/api";
import { FilterIcon } from "@otelo/icons";
import { Button, QueryInput, RangePicker, Tabs } from "@otelo/ui";

import { ApiContext } from "../api";
import { describeFieldOfToken } from "../fieldHelp";
import type { FilterSidebarState } from "../FilterSidebar";
import { highlightQuery } from "../highlight";
import type { ListResult, ListState } from "../list";
import LiveToggle from "../LiveToggle";
import PageBar from "../PageBar";
import { findExpressions, removeExpression } from "../query";
import QueryBarFieldCard from "./query-bar-field-card";

interface ViewOption<V extends string> {
  readonly value: V;
  readonly label: string;
}

interface QueryBarProps<V extends string, R extends ListResult<V>, S extends string> {
  readonly list: ListState<V, R, S>;
  readonly signal: Signal;
  readonly views: ReadonlyArray<ViewOption<V>>;
  readonly filterSidebar?: FilterSidebarState;
  readonly ref: (input: HTMLInputElement) => void;
  readonly children: JSX.Element;
}

export default function QueryBar<V extends string, R extends ListResult<V>, S extends string>(
  props: QueryBarProps<V, R, S>,
) {
  const api = useContext(ApiContext);
  const list = () => props.list;
  return (
    <PageBar
      fetched={list().fetched}
      top={
        <form
          class="flex flex-wrap items-start gap-2 sm:flex-nowrap"
          onSubmit={(e) => {
            e.preventDefault();
            list().runDraftQuery();
          }}
        >
          <QueryInput
            label="Query"
            value={list().shownQuery()}
            highlight={highlightQuery}
            findExpressions={findExpressions}
            removeExpression={removeExpression}
            complete={(query, cursorInChars, abort) =>
              api
                .completeQuery(
                  {
                    signal: props.signal,
                    q: query,
                    cursor: cursorInChars,
                    since: list().since(),
                    until: list().until(),
                  },
                  abort,
                )
                .then((completions) => completions.suggestions)
            }
            help={(query, token, abort) =>
              describeFieldOfToken(
                api,
                props.signal,
                { since: list().since(), until: list().until() },
                query,
                token,
                abort,
              ).then(
                (field) =>
                  field && (() => <QueryBarFieldCard field={field} signal={props.signal} />),
              )
            }
            onInput={(query) => list().setDraftQuery(query)}
            onSubmit={() => list().runDraftQuery()}
            size="lg"
            ref={props.ref}
          />
          <div class="order-last w-full sm:order-none sm:w-auto">
            <RangePicker
              since={latest(list().since)}
              until={latest(list().until)}
              onChange={(since, until) => list().setRange(since, until)}
              size="lg"
            />
          </div>
          <Button type="submit" variant="primary" size="lg">
            Run
          </Button>
        </form>
      }
      end={
        <LiveToggle
          live={latest(list().live)}
          until={latest(list().until)}
          onChange={(live) => list().setLive(live)}
        />
      }
    >
      <Show when={props.filterSidebar}>
        {(sidebar) => (
          <Button
            variant="ghost"
            class="flex items-center gap-1.5 aria-pressed:bg-active aria-pressed:text-ink"
            aria-pressed={sidebar().open() ? "true" : "false"}
            aria-label="Filters"
            title={sidebar().open() ? "Hide the filters" : "Show the filters"}
            onClick={() => sidebar().setOpen(!sidebar().open())}
          >
            <FilterIcon size={14} />
            <span class="max-md:hidden">Filters</span>
          </Button>
        )}
      </Show>
      <Show when={props.views.length > 1}>
        <Tabs
          label="View"
          options={props.views}
          value={latest(list().view)}
          onChange={(view) => list().setView(view)}
        />
      </Show>
      <span>
        <Errored fallback={null}>{props.children}</Errored>
      </span>
    </PageBar>
  );
}
