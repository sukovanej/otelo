import { Match, Show, Switch, useContext } from "solid-js";

import type { LogGroups, LogLine, Logs } from "@otelo/api";
import { EmptyMessage } from "@otelo/ui";

import { ApiContext } from "../api";
import { formatCount } from "../count";
import FilterSidebar, { createFilterSidebarState } from "../FilterSidebar";
import { createListState, usePageKeys } from "../list";
import ListContent from "../ListContent";
import { createPanelState } from "../panel";
import QueryBar from "../QueryBar";
import ServiceFilter from "../ServiceFilter";
import LevelFilter from "./LevelFilter";
import LinePanel from "./LinePanel";
import LogGroupList from "./LogGroupList";
import LogLines, { toLineKey } from "./LogLines";
import LogVolume from "./LogVolume";

const VIEWS = [
  { value: "lines", label: "Lines" },
  { value: "groups", label: "Templates" },
] as const;

const NO_LINES_MESSAGE = "No lines in this range match the query.";

type LogsView = "lines" | "groups";

type LogsResult = LinesResult | GroupsResult;

interface LinesResult {
  readonly view: "lines";
  readonly body: Logs;
}

interface GroupsResult {
  readonly view: "groups";
  readonly body: LogGroups;
}

export default function LogsPage() {
  const api = useContext(ApiContext);
  const list = createListState<LogsView, LogsResult>({
    name: "logs",
    views: ["lines", "groups"],
    firstLimits: { lines: 200, groups: 50 },
    fetch: async (key, signal) =>
      key.view === "groups"
        ? { view: "groups", body: await api.getLogGroups(key, signal) }
        : { view: "lines", body: await api.getLogs(key, signal) },
    pageJoining: {
      readNextCursor: (result) =>
        result.view === "lines" ? (result.body.next ?? undefined) : undefined,
      joinPages: joinLogsPages,
    },
  });

  // The line stays open when a reload or another query no longer brings it.
  const linePanel = createPanelState<LogLine>();
  const selectLine = (line: LogLine | undefined) =>
    line ? linePanel.openPanel(line) : linePanel.closePanel();
  const selectedKey = () => {
    const line = linePanel.item();
    return line && toLineKey(line);
  };

  const filterSidebar = createFilterSidebarState();

  let queryInput: HTMLInputElement | undefined;
  usePageKeys({ queryInput: () => queryInput, onEscape: linePanel.closePanel });

  const lines = () => {
    const result = list.shownResult();
    return result?.view === "lines" ? result.body : undefined;
  };
  const groups = () => {
    const result = list.shownResult();
    return result?.view === "groups" ? result.body : undefined;
  };

  return (
    <div class="flex min-h-0 flex-1 flex-col">
      <QueryBar
        list={list}
        signal="logs"
        placeholder='level >= warn AND service = "api" AND body ~ "payment failed"'
        views={VIEWS}
        filterSidebar={filterSidebar}
        ref={(el) => (queryInput = el)}
      >
        <Switch>
          <Match when={lines()}>
            {(body) => (
              <>
                {formatCount(body().logs.length, "line")}
                <span class="max-md:hidden">
                  {body().next === null ? "" : ", newest first; more match"}
                </span>
              </>
            )}
          </Match>
          <Match when={groups()}>
            {(body) => (
              <>
                {formatCount(body().groups.length, "template")} of{" "}
                {formatCount(body().scanned, "line")}
                {body().partial ? " (the newest only)" : ""}
              </>
            )}
          </Match>
        </Switch>
      </QueryBar>

      <div class="relative flex min-h-0 flex-1">
        <FilterSidebar sidebar={filterSidebar}>
          <LevelFilter list={list} />
          <ServiceFilter signal="logs" list={list} />
        </FilterSidebar>
        <div class="flex min-w-0 flex-1 flex-col">
          <LogVolume query={list.query()} range={list} />

          <ListContent
            list={list}
            signal="logs"
            singularNoun="line"
            panel={
              <Show when={list.view() === "lines" && linePanel.item()}>
                {(line) => (
                  <LinePanel
                    line={line()}
                    linksToTrace
                    onFilter={list.addTerm}
                    onClose={linePanel.closePanel}
                  />
                )}
              </Show>
            }
          >
            <Switch>
              <Match when={lines()}>
                {(body) => (
                  <Show
                    when={body().logs.length > 0}
                    fallback={<EmptyMessage>{NO_LINES_MESSAGE}</EmptyMessage>}
                  >
                    <LogLines
                      lines={body().logs}
                      selectedKey={selectedKey()}
                      onSelect={selectLine}
                    />
                  </Show>
                )}
              </Match>
              <Match when={groups()}>
                {(body) => (
                  <Show
                    when={body().groups.length > 0}
                    fallback={<EmptyMessage>{NO_LINES_MESSAGE}</EmptyMessage>}
                  >
                    <LogGroupList
                      groups={body().groups}
                      onShowLines={(term) => list.addTerm(term, "lines")}
                    />
                  </Show>
                )}
              </Match>
            </Switch>
          </ListContent>
        </div>
      </div>
    </div>
  );
}

function joinLogsPages(shown: LogsResult, page: LogsResult): LogsResult {
  if (shown.view === "lines" && page.view === "lines") {
    return { view: "lines", body: { ...page.body, logs: [...shown.body.logs, ...page.body.logs] } };
  }
  return page;
}
