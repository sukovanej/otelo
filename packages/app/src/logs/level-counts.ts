import type { Api, AttributeValue, LogCounts } from "@otelo/api";
import type { LevelName } from "@otelo/ui";

import type { FetchState } from "../fetch";
import type { VolumeRange } from "../ListVolume";
import { createWholeRangeFetch } from "../services/range";
import { parseLevelName } from "./level";

export function createLevelCountsFetch(
  api: Api,
  queryName: string,
  range: Pick<VolumeRange, "since" | "until" | "live">,
  query: () => string,
): FetchState<LogCounts> {
  return createWholeRangeFetch(
    range,
    queryName,
    () => ({ q: query().trim() }),
    (key, signal) =>
      api.getLogCounts({ q: key.q, since: key.since, until: key.until, by: "level" }, signal),
  );
}

export function readLevelName(value: AttributeValue | undefined): LevelName {
  return (typeof value === "string" && parseLevelName(value)) || "UNSPECIFIED";
}
