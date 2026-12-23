import { createMemo, untrack, useContext } from "solid-js";

import { CheckboxGroup } from "@otelo/ui";

import { ApiContext } from "../api";
import FilterCount from "../FilterCount";
import type { FilteredList } from "../FilterSidebar";
import { findFieldTerm, removeFieldTerm, replaceFieldTerm } from "../query";
import { createSpanVolumeFetch } from "./span-volume-fetch";

const FAILED = "failed";

interface ErrorFilterProps {
  readonly list: FilteredList;
}

export default function ErrorFilter(props: ErrorFilterProps) {
  const api = useContext(ApiContext);
  const fetchedVolume = createSpanVolumeFetch(
    api,
    "error-filter-counts",
    untrack(() => props.list),
    () => removeFieldTerm(props.list.query(), "error", ["="]),
  );
  const counts = createMemo(() => {
    const answer = fetchedVolume.data();
    return answer && new Map([[FAILED, answer.spans.errors]]);
  });
  const findErrorTerm = () => findFieldTerm(props.list.shownQuery(), "error", ["="]);
  const isErrorOnly = () => findErrorTerm()?.values[0]?.toLowerCase() === "true";
  return (
    <CheckboxGroup
      label="Status"
      options={[FAILED]}
      checked={isErrorOnly() ? [FAILED] : []}
      emptyMessage=""
      drawOption={() => "Errors only"}
      drawCount={(option) => <FilterCount counts={counts} option={option} singularNoun="span" />}
      pickColor={() => "var(--color-error)"}
      onChange={(checked) =>
        props.list.runQuery(
          replaceFieldTerm(
            props.list.shownQuery(),
            findErrorTerm(),
            checked.length > 0 ? "error = true" : undefined,
          ),
        )
      }
    />
  );
}
