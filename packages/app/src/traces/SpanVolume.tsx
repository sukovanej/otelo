import { createMemo, untrack, useContext } from "solid-js";

import type { SpanGroups } from "@otelo/api";

import { ApiContext } from "../api";
import ListVolume, { type Volume, type VolumeRange } from "../ListVolume";
import { toTimeFrame } from "../services/frame";
import { createSpanVolumeFetch } from "./span-volume-fetch";

interface SpanVolumeProps {
  readonly query: string;
  readonly range: VolumeRange;
}

export default function SpanVolume(props: SpanVolumeProps) {
  const api = useContext(ApiContext);
  const fetched = createSpanVolumeFetch(
    api,
    "span-volume",
    untrack(() => props.range),
    () => props.query,
  );
  const volume = createMemo(() => {
    const answer = fetched.data();
    return answer && toSpanVolume(answer);
  });
  return (
    <ListVolume
      label="Spans that failed and that did not in each step"
      emptyMessage="No spans in this range"
      volume={volume()}
      loading={fetched.loading()}
      range={props.range}
    />
  );
}

function toSpanVolume(answer: SpanGroups): Volume {
  return {
    frame: toTimeFrame(answer),
    series: [
      {
        label: "Error",
        values: answer.buckets.map((bucket) => bucket.spans.errors),
        color: "error",
      },
      {
        label: "OK",
        values: answer.buckets.map((bucket) => bucket.spans.count - bucket.spans.errors),
        color: "accent",
      },
    ],
  };
}
