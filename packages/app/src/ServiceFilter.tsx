import { createMemo, Errored, latest, untrack, useContext } from "solid-js";

import type { Api, AttributeValue } from "@otelo/api";
import { LanguageIcon } from "@otelo/icons";
import { CheckboxGroup } from "@otelo/ui";

import { ApiContext } from "./api";
import { createFetch } from "./fetch";
import FilterCount, { type FilterCounts } from "./FilterCount";
import type { FilteredList } from "./FilterSidebar";
import {
  findFieldTerm,
  quoteString,
  removeFieldTerm,
  replaceFieldTerm,
  writeFieldTerm,
} from "./query";
import { readLanguageIconId } from "./semantics";
import { createWholeRangeFetch, type RangeBounds } from "./services/range";

const MAX_COUNTED_SERVICES = 200;

const SERVICE_OPERATORS = ["in", "="] as const;

const COUNTED_NOUNS: Record<ServiceSignal, string> = { logs: "line", spans: "span" };

type ServiceSignal = "logs" | "spans";

interface ListedService {
  readonly name: string;
  readonly language: string | undefined;
}

interface ServiceFilterProps {
  readonly signal: ServiceSignal;
  readonly list: FilteredList;
}

export default function ServiceFilter(props: ServiceFilterProps) {
  const api = useContext(ApiContext);
  const fetchedServices = createFetch(
    "services",
    () => ({ since: props.list.since(), until: props.list.until() }),
    api.getServices,
  );
  const fetchedCounts = createWholeRangeFetch(
    untrack(() => props.list),
    "service-filter-counts",
    () => ({
      signal: props.signal,
      q: removeFieldTerm(props.list.query(), "service", SERVICE_OPERATORS).trim(),
    }),
    (key, abortSignal) => fetchServiceCounts(api, key, abortSignal),
  );
  const listedServices = createMemo(() =>
    (fetchedServices.data()?.services ?? [])
      .filter((service) => service.stats[props.signal] > 0)
      .map((service) => ({
        name: service.service,
        language: readLanguageIconId(service.resource),
      })),
  );
  const findServiceTerm = () =>
    findFieldTerm(props.list.shownQuery(), "service", SERVICE_OPERATORS);
  const listCheckedNames = () => findServiceTerm()?.values ?? [];
  const drawGroup = (listServices: () => ReadonlyArray<ListedService>) => (
    <CheckboxGroup
      label="Service"
      options={[
        ...new Set([...listServices().map((service) => service.name), ...listCheckedNames()]),
      ].toSorted((a, b) => a.localeCompare(b))}
      checked={listCheckedNames()}
      emptyMessage="None in this range"
      drawOption={(name) => (
        <>
          <LanguageIcon
            size={15}
            language={listServices().find((service) => service.name === name)?.language}
            title=""
          />
          <span class="truncate" title={name}>
            {name}
          </span>
        </>
      )}
      drawCount={(name) => (
        <FilterCount
          counts={fetchedCounts.data}
          option={name}
          singularNoun={COUNTED_NOUNS[props.signal]}
        />
      )}
      pickColor={() => "var(--color-accent)"}
      onChange={(names) =>
        props.list.runQuery(
          replaceFieldTerm(
            props.list.shownQuery(),
            findServiceTerm(),
            writeFieldTerm("service", names.map(quoteString)),
          ),
        )
      }
    />
  );
  return (
    <Errored fallback={drawGroup(() => [])}>{drawGroup(() => latest(listedServices))}</Errored>
  );
}

interface ServiceCountsKey extends RangeBounds {
  readonly signal: ServiceSignal;
  readonly q: string;
}

async function fetchServiceCounts(
  api: Api,
  key: ServiceCountsKey,
  abortSignal: AbortSignal,
): Promise<FilterCounts> {
  const query = {
    q: key.q,
    since: key.since,
    until: key.until,
    by: "service",
    limit: MAX_COUNTED_SERVICES,
  };
  if (key.signal === "logs") {
    const { groups } = await api.getLogCounts(query, abortSignal);
    return new Map(groups.map((group) => [toServiceName(group.values["service"]), group.count]));
  }
  const { groups } = await api.getSpanGroups(query, abortSignal);
  return new Map(
    groups.map((group) => [toServiceName(group.values["service"]), group.spans.count]),
  );
}

function toServiceName(value: AttributeValue | undefined): string {
  return typeof value === "string" ? value : "";
}
