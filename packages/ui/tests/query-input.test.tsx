import { captureArtifact, expectRerunBudget } from "@solidjs/diagnostics";
import { createSignal } from "solid-js";
import { expect, test } from "vitest";
import { page, userEvent } from "vitest/browser";

import { expectNoReactivityMistakes, mountView } from "@otelo/testing";

import { QueryInput } from "../src";
import type { Suggestion } from "../src/completion";

const FIELD_SUGGESTIONS: ReadonlyArray<Suggestion> = Array.from({ length: 12 }, (_, index) => ({
  text: `service.attribute_${index}`,
  start: 0,
  end: 1,
  kind: "attribute",
  detail: null,
}));

test("moving through the suggestions redraws only the two that change, and the field", async () => {
  mountView(() => (
    <QueryInput
      label="Query"
      value=""
      highlight={(query) => [{ kind: "undecided", start: 0, end: Array.from(query).length }]}
      findExpressions={() => []}
      removeExpression={(text) => text}
      complete={() => Promise.resolve([...FIELD_SUGGESTIONS])}
      help={() => Promise.resolve(undefined)}
      onInput={() => {}}
      onSubmit={() => {}}
    />
  ));
  await userEvent.type(page.getByRole("combobox", { name: "Query" }), "s");
  await expect.element(page.getByRole("option").first()).toHaveAttribute("aria-selected", "true");

  const { artifact } = await captureArtifact(async () => {
    await userEvent.keyboard("{ArrowDown}");
    await expect.element(page.getByRole("option").nth(1)).toHaveAttribute("aria-selected", "true");
  });

  expectRerunBudget(artifact, 4);
  expectNoReactivityMistakes(artifact);
});

test("Enter takes the first suggestion, and runs the query once nothing is left to complete", async () => {
  const submitted = mountServiceQuery();
  const input = page.getByRole("combobox", { name: "Query" });

  const { artifact } = await captureArtifact(async () => {
    await userEvent.type(input, "ser");
    await expect.element(page.getByRole("option").first()).toHaveAttribute("aria-selected", "true");
    await userEvent.keyboard("{Enter}");
    await expect.element(input).toHaveValue("service");
    expect(submitted).toEqual([]);

    await userEvent.keyboard("{Enter}");
    expect(submitted).toEqual(["service"]);
  });

  expectNoReactivityMistakes(artifact);
});

test("Enter runs a query whose last word is written out while the list is open", async () => {
  const submitted = mountServiceQuery();

  const { artifact } = await captureArtifact(async () => {
    await userEvent.type(page.getByRole("combobox", { name: "Query" }), "service");
    await expect.element(page.getByRole("option").first()).toBeInTheDocument();
    await userEvent.keyboard("{Enter}");
    expect(submitted).toEqual(["service"]);
  });

  expectNoReactivityMistakes(artifact);
});

test("Shift+Enter runs the query as it is, past an open list", async () => {
  const submitted = mountServiceQuery();

  const { artifact } = await captureArtifact(async () => {
    await userEvent.type(page.getByRole("combobox", { name: "Query" }), "ser");
    await expect.element(page.getByRole("option").first()).toBeInTheDocument();
    await userEvent.keyboard("{Shift>}{Enter}{/Shift}");
    expect(submitted).toEqual(["ser"]);
    await expect.element(page.getByRole("listbox")).not.toBeInTheDocument();
  });

  expectNoReactivityMistakes(artifact);
});

function mountServiceQuery(): ReadonlyArray<string> {
  const submitted: string[] = [];
  mountView(() => {
    const [query, setQuery] = createSignal("");
    return (
      <QueryInput
        label="Query"
        value={query()}
        highlight={(text) => [{ kind: "undecided", start: 0, end: Array.from(text).length }]}
        findExpressions={() => []}
        removeExpression={(text) => text}
        complete={(text) =>
          Promise.resolve(
            ["service", "service.version"].map((name) => ({
              text: name,
              start: 0,
              end: Array.from(text).length,
              kind: "field",
              detail: null,
            })),
          )
        }
        help={() => Promise.resolve(undefined)}
        onInput={setQuery}
        onSubmit={() => submitted.push(query())}
      />
    );
  });
  return submitted;
}
