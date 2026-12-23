import { type Accessor, Errored, latest, Show } from "solid-js";

import { formatCount } from "./count";

const COMPACT_FORMAT = new Intl.NumberFormat("en", {
  notation: "compact",
  maximumFractionDigits: 1,
});

export type FilterCounts = ReadonlyMap<string, number>;

interface FilterCountProps {
  readonly counts: Accessor<FilterCounts | undefined>;
  readonly option: string;
  readonly singularNoun: string;
}

// A query that fails has no counts, and its filters stay usable without them.
export default function FilterCount(props: FilterCountProps) {
  const count = () => latest(props.counts)?.get(props.option) ?? 0;
  return (
    <Errored fallback={null}>
      <Show when={latest(props.counts) !== undefined}>
        <span
          class={{ "opacity-50": count() === 0 }}
          title={formatCount(count(), props.singularNoun)}
        >
          {COMPACT_FORMAT.format(count())}
        </span>
      </Show>
    </Errored>
  );
}
