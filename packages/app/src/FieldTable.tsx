import { For, Match, Show, Switch } from "solid-js";

import type { AttributeValue } from "@otelo/api";
import { Button, LevelBadge, SpanKindBadge, SpanStatusBadge, SqlCode } from "@otelo/ui";

import { link } from "./classes";
import type { Field } from "./field";

interface FieldTableProps {
  readonly fields: ReadonlyArray<Field>;
  readonly pluralNoun: string;
  readonly onFilter: (term: string) => void;
}

export default function FieldTable(props: FieldTableProps) {
  return (
    <table class="w-full border-collapse max-md:block">
      <tbody class="max-md:block">
        <For each={props.fields}>
          {(field) => (
            <tr class="group max-md:grid max-md:grid-cols-[minmax(0,1fr)_auto] max-md:items-center max-md:border-b max-md:border-line max-md:py-1.5 max-md:last:border-b-0">
              <th
                scope="row"
                title={field.query.kind === "unnamed" ? undefined : field.query.name}
                class="w-[1%] py-px pr-4 text-left align-top font-normal whitespace-nowrap text-muted max-md:col-span-2 max-md:w-auto max-md:pr-0 max-md:text-2xs max-md:wrap-anywhere max-md:whitespace-normal"
              >
                {field.label}
              </th>
              <td class="py-px pr-2 align-top whitespace-pre-wrap wrap-anywhere">
                <Switch fallback={formatAttributeValue(field.value)}>
                  <Match when={field.href}>
                    {(href) => (
                      <a href={href()} class={link}>
                        {formatAttributeValue(field.value)}
                      </a>
                    )}
                  </Match>
                  <Match when={field.view.kind === "sql_query"}>
                    <SqlCode text={formatAttributeValue(field.value)} />
                  </Match>
                  <Match when={field.view.kind === "level" && field.view}>
                    {(view) => <LevelBadge level={view().level} />}
                  </Match>
                  <Match when={field.view.kind === "span_kind"}>
                    <SpanKindBadge kind={formatAttributeValue(field.value)} />
                  </Match>
                  <Match when={field.view.kind === "span_status"}>
                    <SpanStatusBadge status={formatAttributeValue(field.value)} />
                  </Match>
                </Switch>
              </td>
              <td class="w-[1%] py-px align-top whitespace-nowrap max-md:w-auto max-md:self-start">
                <Show when={field.query.kind === "comparable" && field.query}>
                  {(query) => (
                    <>
                      <Button
                        size="sm"
                        class="ml-0.5 opacity-0 group-hover:opacity-100 focus-visible:opacity-100 pointer-coarse:opacity-100"
                        title={`Keep ${props.pluralNoun} where ${query().name} = ${query().literal}`}
                        onClick={() => props.onFilter(`${query().name} = ${query().literal}`)}
                      >
                        =
                      </Button>
                      <Button
                        size="sm"
                        class="ml-0.5 opacity-0 group-hover:opacity-100 focus-visible:opacity-100 pointer-coarse:opacity-100"
                        title={`Drop ${props.pluralNoun} where ${query().name} = ${query().literal}`}
                        onClick={() => props.onFilter(`${query().name} != ${query().literal}`)}
                      >
                        ≠
                      </Button>
                    </>
                  )}
                </Show>
              </td>
            </tr>
          )}
        </For>
      </tbody>
    </table>
  );
}

function formatAttributeValue(value: AttributeValue): string {
  return typeof value === "string" ? value : JSON.stringify(value);
}
