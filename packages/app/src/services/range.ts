import { type SearchParams, useSearchParams } from "@solidjs/router";
import type { Accessor } from "solid-js";

import { toQueryString } from "@otelo/api";

import { createFetch, createWholeFetch, type FetchState } from "../fetch";
import { DEFAULT_SINCE } from "../list";

export interface RangeState {
  readonly since: () => string;
  readonly until: () => string;
  readonly live: () => boolean;
  readonly setRange: (since: string, until: string) => void;
  readonly setLive: (live: boolean) => void;
  readonly toSearch: (params?: Record<string, string | undefined>) => string;
}

interface RangeSearchParams extends SearchParams {
  readonly since?: string;
  readonly until?: string;
  readonly live?: string;
}

export function useRange(): RangeState {
  const [params, setParams] = useSearchParams<RangeSearchParams>();
  const since = () => params.since || DEFAULT_SINCE;
  const until = () => params.until ?? "";
  return {
    since,
    until,
    live: () => params.live === "1" && until() === "",
    setRange: (newSince, newUntil) =>
      setParams({
        since: newSince === DEFAULT_SINCE ? undefined : newSince,
        until: newUntil || undefined,
      }),
    setLive: (enabled) => setParams({ live: enabled ? "1" : undefined }),
    toSearch: (extraParams = {}) =>
      toQueryString({
        ...extraParams,
        since: since() === DEFAULT_SINCE ? undefined : since(),
        until: until() || undefined,
      }),
  };
}

export interface RangeBounds {
  readonly since: string;
  readonly until: string;
}

type LiveRange = Pick<RangeState, "since" | "until" | "live">;

export function createRangeFetch<K, T>(
  range: LiveRange,
  queryName: string,
  key: Accessor<K>,
  fetcher: (key: K & RangeBounds, signal: AbortSignal) => Promise<T>,
): FetchState<T> {
  return createFetch(queryName, addRangeBounds(range, key), fetcher, range.live, key);
}

export function createWholeRangeFetch<K, T>(
  range: LiveRange,
  queryName: string,
  key: Accessor<K>,
  fetcher: (key: K & RangeBounds, signal: AbortSignal) => Promise<T>,
): FetchState<T> {
  return createWholeFetch(queryName, addRangeBounds(range, key), fetcher, range.live, key);
}

function addRangeBounds<K>(range: LiveRange, key: Accessor<K>): Accessor<K & RangeBounds> {
  return () => ({ ...key(), since: range.since(), until: range.until() });
}
