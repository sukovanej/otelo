import { useQueryClient } from "@tanstack/solid-query";
import { createMemo, createSignal, onSettled, Show, useContext } from "solid-js";

import type { Indexing } from "@otelo/api";

import { ApiContext } from "./api";

const INDEXED_SIGNALS = ["logs", "spans", "metrics"] as const satisfies ReadonlyArray<
  keyof Indexing
>;

interface IndexingProgress {
  readonly name: string;
  readonly missingData: string;
  readonly percent: number;
}

export default function IndexingProgressBar() {
  const api = useContext(ApiContext);
  const queryClient = useQueryClient();
  const [indexing, setIndexing] = createSignal<Indexing>();
  const showIndexing = (nextIndexing: Indexing) => {
    const shownIndexing = indexing();
    if (shownIndexing && hasNewAnswers(shownIndexing, nextIndexing))
      void queryClient.invalidateQueries();
    setIndexing(nextIndexing);
  };
  onSettled(() => api.subscribeToIndexing(showIndexing));
  const progress = createMemo(() => {
    const shownIndexing = indexing();
    return shownIndexing && describeProgress(shownIndexing);
  });

  return (
    <Show when={progress()}>
      {(shownProgress) => (
        <div class="shrink-0 border-b border-line bg-surface">
          <div class="flex items-center gap-3 px-4 py-1.5 text-muted">
            <span class="min-w-0">
              {shownProgress().name}. {shownProgress().missingData}
            </span>
            <span class="ml-auto shrink-0 whitespace-nowrap text-ink tabular-nums">
              {shownProgress().percent} %
            </span>
          </div>
          <div
            role="progressbar"
            aria-label={shownProgress().name}
            aria-valuemin={0}
            aria-valuemax={100}
            aria-valuenow={shownProgress().percent}
            class="h-1 bg-line"
          >
            <div
              class="h-full bg-accent transition-[width] duration-1000 ease-linear"
              style={{ width: `${shownProgress().percent}%` }}
            />
          </div>
        </div>
      )}
    </Show>
  );
}

function describeProgress(indexing: Indexing): IndexingProgress | undefined {
  if (INDEXED_SIGNALS.some((signal) => indexing[signal].state === "catching_up")) {
    return {
      name: "Indexing the journal",
      missingData: "Pages show the newest telemetry once it finishes.",
      percent: measureIndexedPercent(indexing),
    };
  }
  if (indexing.metrics.state === "summarizing") {
    return {
      name: "Summarizing the metrics",
      missingData: "Ranges over 6 hours miss the newest metrics until it finishes.",
      percent: indexing.metrics.summarized_percent,
    };
  }
  return undefined;
}

function hasNewAnswers(shownIndexing: Indexing, nextIndexing: Indexing): boolean {
  return INDEXED_SIGNALS.some((signal) => {
    const shownState = shownIndexing[signal].state;
    const nextState = nextIndexing[signal].state;
    return (
      (shownState === "catching_up" &&
        (nextState === "summarizing" || nextState === "caught_up")) ||
      (shownState === "summarizing" && nextState === "caught_up")
    );
  });
}

function measureIndexedPercent(indexing: Indexing): number {
  const percents = INDEXED_SIGNALS.map((signal) => {
    const signalIndexing = indexing[signal];
    if (signalIndexing.state === "catching_up") return signalIndexing.indexed_percent;
    return signalIndexing.state === "starting" ? 0 : 100;
  });
  return Math.round(percents.reduce((sum, percent) => sum + percent, 0) / percents.length);
}
