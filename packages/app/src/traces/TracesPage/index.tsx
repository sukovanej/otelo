import { type SearchParams, useNavigate, useSearchParams } from "@solidjs/router";
import { createSignal, latest, Match, Show, Switch, useContext } from "solid-js";

import { toQueryString, type SpanSort, type Spans, type Traces, type TraceSpan } from "@otelo/api";
import { EmptyMessage } from "@otelo/ui";

import { ApiContext } from "../../api";
import { formatCount } from "../../count";
import FilterSidebar, { createFilterSidebarState } from "../../FilterSidebar";
import { createListState, usePageKeys } from "../../list";
import ListContent from "../../ListContent";
import { createPanelState } from "../../panel";
import { addTerm } from "../../query";
import QueryBar from "../../QueryBar";
import ServiceFilter from "../../ServiceFilter";
import ErrorFilter from "../ErrorFilter";
import { SPAN_SORT_DESCRIPTIONS, SPAN_SORTS } from "../sort";
import SpanPanel from "../span-panel";
import SpanList, { toSpanKey } from "../SpanList";
import SpanVolume from "../SpanVolume";
import TraceList from "../TraceList";
import TracesPageTraceModal from "./traces-page-trace-modal";

const VIEWS = [
  { value: "traces", label: "Traces" },
  { value: "spans", label: "Spans" },
] as const;

type TracesView = "traces" | "spans";

type TracesResult = TraceListResult | SpanListResult;

interface TraceListResult {
  readonly view: "traces";
  readonly body: Traces;
}

interface SpanListResult {
  readonly view: "spans";
  readonly body: Spans;
}

interface OpenTraceSearchParams extends SearchParams {
  readonly trace?: string;
}

export default function TracesPage() {
  const api = useContext(ApiContext);
  const list = createListState<TracesView, TracesResult, SpanSort>({
    name: "traces",
    views: ["traces", "spans"],
    sorts: SPAN_SORTS,
    firstLimits: { traces: 50, spans: 200 },
    fetch: async (key, signal) =>
      key.view === "spans"
        ? { view: "spans", body: await api.getSpans(key, signal) }
        : { view: "traces", body: await api.getTraces(key, signal) },
    pageJoining: {
      readNextCursor: (result) => result.body.next ?? undefined,
      joinPages: joinTracesPages,
    },
  });

  // The span stays open when a reload or another query no longer brings it.
  const spanPanel = createPanelState<TraceSpan>();
  const selectSpan = (span: TraceSpan | undefined) =>
    span ? spanPanel.openPanel(span) : spanPanel.closePanel();
  const selectedKey = () => {
    const span = spanPanel.item();
    return span && toSpanKey(span);
  };

  const [params, setParams] = useSearchParams<OpenTraceSearchParams>();
  const [initialSpanId, setInitialSpanId] = createSignal<string>();
  const openTrace = (traceId: string, spanId?: string) => {
    setInitialSpanId(spanId);
    setParams({ trace: traceId });
  };
  const navigate = useNavigate();

  const filterSidebar = createFilterSidebarState();

  let queryInput: HTMLInputElement | undefined;
  usePageKeys({ queryInput: () => queryInput, onEscape: spanPanel.closePanel });

  const sort = () => list.sortOrder() ?? "newest";
  const describeMoreMatching = (next: string | null) =>
    next === null ? "" : `, ${SPAN_SORT_DESCRIPTIONS[sort()]}; more match`;

  const traces = () => {
    const result = list.shownResult();
    return result?.view === "traces" ? result.body : undefined;
  };
  const spans = () => {
    const result = list.shownResult();
    return result?.view === "spans" ? result.body : undefined;
  };

  return (
    <div class="flex min-h-0 flex-1 flex-col">
      <QueryBar
        list={list}
        signal="spans"
        placeholder='service = "api" AND duration > 500ms AND error = true'
        views={VIEWS}
        filterSidebar={filterSidebar}
        ref={(el) => (queryInput = el)}
      >
        <Switch>
          <Match when={traces()}>
            {(body) => (
              <>
                {formatCount(body().traces.length, "trace")}
                <span class="max-md:hidden">{describeMoreMatching(body().next)}</span>
              </>
            )}
          </Match>
          <Match when={spans()}>
            {(body) => (
              <>
                {formatCount(body().spans.length, "span")}
                <span class="max-md:hidden">{describeMoreMatching(body().next)}</span>
              </>
            )}
          </Match>
        </Switch>
      </QueryBar>

      <div class="relative flex min-h-0 flex-1">
        <FilterSidebar sidebar={filterSidebar}>
          <ErrorFilter list={list} />
          <ServiceFilter signal="spans" list={list} />
        </FilterSidebar>
        <div class="flex min-w-0 flex-1 flex-col">
          <SpanVolume query={list.query()} range={list} />

          <ListContent
            list={list}
            signal="spans"
            singularNoun="span"
            panel={
              <Show when={list.view() === "spans" && spanPanel.item()}>
                {(span) => (
                  <SpanPanel
                    span={span()}
                    onFilter={list.addTerm}
                    onOpenTrace={(openedSpan) => openTrace(openedSpan.trace_id, openedSpan.span_id)}
                    onClose={spanPanel.closePanel}
                  />
                )}
              </Show>
            }
          >
            <Switch>
              <Match when={traces()}>
                {(body) => (
                  <Show
                    when={body().traces.length > 0}
                    fallback={
                      <EmptyMessage>
                        No trace in this range has a span that matches the query.
                      </EmptyMessage>
                    }
                  >
                    <TraceList
                      traces={body().traces}
                      onOpen={openTrace}
                      sorting={{ sort: latest(sort), onSort: list.setSortOrder }}
                    />
                  </Show>
                )}
              </Match>
              <Match when={spans()}>
                {(body) => (
                  <Show
                    when={body().spans.length > 0}
                    fallback={<EmptyMessage>No spans in this range match the query.</EmptyMessage>}
                  >
                    <SpanList
                      spans={body().spans}
                      selectedKey={selectedKey()}
                      onSelect={selectSpan}
                      sorting={{ sort: latest(sort), onSort: list.setSortOrder }}
                    />
                  </Show>
                )}
              </Match>
            </Switch>
          </ListContent>
        </div>
      </div>

      <Show when={params.trace} keyed>
        {(id) => (
          <TracesPageTraceModal
            id={id}
            initialSpanId={initialSpanId()}
            // A span filter narrows the list under the modal, and shows its spans.
            onFilterSpans={(term) =>
              setParams({ trace: undefined, view: "spans", q: addTerm(list.query(), term) })
            }
            onFilterLogs={(term) => navigate(`/logs${toQueryString({ q: term })}`)}
            onClose={() => setParams({ trace: undefined })}
          />
        )}
      </Show>
    </div>
  );
}

function joinTracesPages(shown: TracesResult, page: TracesResult): TracesResult {
  if (shown.view === "spans" && page.view === "spans") {
    return {
      view: "spans",
      body: { ...page.body, spans: [...shown.body.spans, ...page.body.spans] },
    };
  }
  if (shown.view === "traces" && page.view === "traces") {
    return {
      view: "traces",
      body: { ...page.body, traces: [...shown.body.traces, ...page.body.traces] },
    };
  }
  return page;
}
