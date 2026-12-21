import { createMemo, untrack, useContext } from "solid-js";

import type { AttributeValue, LogCounts } from "@otelo/api";
import type { LevelName } from "@otelo/ui";
import type { SeriesColor, TimeSeries } from "@otelo/viz";

import { ApiContext } from "../api";
import ListVolume, { type Volume, type VolumeRange } from "../ListVolume";
import { toTimeFrame } from "../services/frame";
import { createWholeRangeFetch } from "../services/range";
import { parseLevelName } from "./level";

const STACKED_LEVELS: ReadonlyArray<LevelName> = [
  "FATAL",
  "ERROR",
  "WARN",
  "INFO",
  "DEBUG",
  "TRACE",
  "UNSPECIFIED",
];

const LEVEL_COLORS: Record<LevelName, SeriesColor> = {
  FATAL: "fatal",
  ERROR: "error",
  WARN: "warn",
  INFO: "info",
  DEBUG: "debug",
  TRACE: "trace",
  UNSPECIFIED: "muted",
};

interface LogVolumeProps {
  readonly query: string;
  readonly range: VolumeRange;
}

export default function LogVolume(props: LogVolumeProps) {
  const api = useContext(ApiContext);
  const fetched = createWholeRangeFetch(
    untrack(() => props.range),
    "log-volume",
    () => ({ q: props.query.trim() }),
    (key, signal) =>
      api.getLogCounts({ q: key.q, since: key.since, until: key.until, by: "level" }, signal),
  );
  const volume = createMemo(() => {
    const answer = fetched.data();
    return answer && toLogVolume(answer);
  });
  return (
    <ListVolume
      label="Lines by level in each step"
      emptyMessage="No lines in this range"
      volume={volume()}
      loading={fetched.loading()}
      range={props.range}
    />
  );
}

function toLogVolume(answer: LogCounts): Volume {
  const countsByLevel = new Map(
    answer.groups.map((group) => [
      readLevelName(group.values["level"]),
      group.buckets.map((bucket) => bucket.count),
    ]),
  );
  const series = STACKED_LEVELS.flatMap((level): TimeSeries[] => {
    const values = countsByLevel.get(level);
    return values ? [{ label: level, values, color: LEVEL_COLORS[level] }] : [];
  });
  return { frame: toTimeFrame(answer), series };
}

function readLevelName(value: AttributeValue | undefined): LevelName {
  return (typeof value === "string" && parseLevelName(value)) || "UNSPECIFIED";
}
