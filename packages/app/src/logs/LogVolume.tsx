import { createMemo, untrack, useContext } from "solid-js";

import type { LogCounts } from "@otelo/api";
import type { LevelName } from "@otelo/ui";
import type { SeriesColor, TimeSeries } from "@otelo/viz";

import { ApiContext } from "../api";
import ListVolume, { type Volume, type VolumeRange } from "../ListVolume";
import { toTimeFrame } from "../services/frame";
import { createLevelCountsFetch, readLevelName } from "./level-counts";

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
  const fetched = createLevelCountsFetch(
    api,
    "log-volume",
    untrack(() => props.range),
    () => props.query,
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
