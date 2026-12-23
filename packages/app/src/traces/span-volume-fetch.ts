import type { Api, SpanGroups } from "@otelo/api";

import type { FetchState } from "../fetch";
import type { VolumeRange } from "../ListVolume";
import { createWholeRangeFetch } from "../services/range";

export function createSpanVolumeFetch(
  api: Api,
  queryName: string,
  range: Pick<VolumeRange, "since" | "until" | "live">,
  query: () => string,
): FetchState<SpanGroups> {
  return createWholeRangeFetch(
    range,
    queryName,
    () => ({ q: query().trim() }),
    (key, signal) =>
      api.getSpanGroups({ q: key.q, since: key.since, until: key.until, limit: 1 }, signal),
  );
}
