import { createMemo, untrack, useContext } from "solid-js";

import { CheckboxGroup } from "@otelo/ui";

import { ApiContext } from "../api";
import FilterCount from "../FilterCount";
import type { FilteredList } from "../FilterSidebar";
import {
  type FieldTerm,
  findFieldTerm,
  removeFieldTerm,
  replaceFieldTerm,
  writeFieldTerm,
} from "../query";
import { createLevelCountsFetch, readLevelName } from "./level-counts";

const LEVEL_LABELS: Record<string, string> = {
  fatal: "Fatal",
  error: "Error",
  warn: "Warn",
  info: "Info",
  debug: "Debug",
  trace: "Trace",
};

const LEVELS_BY_SEVERITY = Object.keys(LEVEL_LABELS);

const LEVEL_OPERATORS = ["in", "=", ">="] as const;

interface LevelFilterProps {
  readonly list: FilteredList;
}

export default function LevelFilter(props: LevelFilterProps) {
  const api = useContext(ApiContext);
  const fetchedCounts = createLevelCountsFetch(
    api,
    "level-filter-counts",
    untrack(() => props.list),
    () => removeFieldTerm(props.list.query(), "level", LEVEL_OPERATORS),
  );
  const counts = createMemo(() => {
    const answer = fetchedCounts.data();
    return (
      answer &&
      new Map(
        answer.groups.map((group) => [
          readLevelName(group.values["level"]).toLowerCase(),
          group.count,
        ]),
      )
    );
  });
  const findLevelTerm = () => findFieldTerm(props.list.shownQuery(), "level", LEVEL_OPERATORS);
  return (
    <CheckboxGroup
      label="Level"
      options={LEVELS_BY_SEVERITY}
      checked={listLevelsOfTerm(findLevelTerm())}
      emptyMessage=""
      drawOption={(level) => LEVEL_LABELS[level]}
      drawCount={(level) => <FilterCount counts={counts} option={level} singularNoun="line" />}
      pickColor={(level) => `var(--color-${level})`}
      onChange={(levels) =>
        props.list.runQuery(
          replaceFieldTerm(
            props.list.shownQuery(),
            findLevelTerm(),
            writeFieldTerm("level", levels),
          ),
        )
      }
    />
  );
}

function listLevelsOfTerm(term: FieldTerm | undefined): string[] {
  const levels = (term?.values ?? []).map((level) => level.toLowerCase());
  if (term?.operator !== ">=") return levels;
  return LEVELS_BY_SEVERITY.slice(
    0,
    LEVELS_BY_SEVERITY.findIndex((level) => levels.includes(level)) + 1,
  );
}
