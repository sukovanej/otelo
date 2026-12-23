import { captureArtifact } from "@solidjs/diagnostics";
import { expect, test } from "vitest";
import { cdp, page, userEvent } from "vitest/browser";

import type { Api } from "@otelo/api";
import { createHeldAnswers, expectNoReactivityMistakes } from "@otelo/testing";

import { createFakeApi } from "./fake-api";
import { toLogLine, toLogs } from "./fixtures";
import { type MountedApp, mountApp } from "./mount";
import { readBox, switchToPhoneScreen } from "./screen";

const TWO_TERMS = 'level >= info AND service = "api"';

const queryField = page.getByRole("combobox", { name: "Query" });

test("a finished expression turns into a box while the next one is typed", async () => {
  const { artifact } = await captureArtifact(async () => {
    const app = mountLogs("");
    await userEvent.type(queryField, 'service = "api"');
    await expect.element(queryField).toHaveValue('service = "api"');
    expect(listBoxes()).toEqual([]);

    await userEvent.keyboard(" and level");
    await expect.element(queryField).toHaveValue("and level");
    expect(listBoxes()).toEqual(["service = api"]);

    await userEvent.keyboard(" = error");
    await expect.element(queryField).toHaveValue("level = error");

    await userEvent.keyboard("{Enter}");
    await expect.element(queryField).toHaveValue("");
    expect(listBoxes()).toEqual(["service = api", "level = error"]);
    await expectQueryToRun(app, 'service = "api" and level = error');
  });

  expectNoReactivityMistakes(artifact);
});

test("a word typed right after a box gets a space before it", async () => {
  const { artifact } = await captureArtifact(async () => {
    const app = mountLogs("level = info");
    await userEvent.type(queryField, "or a = 1{Enter}");
    await expectQueryToRun(app, "level = info or a = 1");
  });

  expectNoReactivityMistakes(artifact);
});

test("a click on a value selects it, so typing replaces it", async () => {
  const { artifact } = await captureArtifact(async () => {
    const app = mountLogs(`${TWO_TERMS} AND a = 1`);
    await userEvent.click(findBox('service = "api"').getByText("api"));
    await expect.element(queryField).toHaveValue('service = "api"');
    expect(listBoxes()).toEqual(["level >= info", "a = 1"]);

    await userEvent.keyboard("web{Enter}");
    await expectQueryToRun(app, "level >= info AND service = web AND a = 1");
    expect(listBoxes()).toEqual(["level >= info", "service = web", "a = 1"]);
  });

  expectNoReactivityMistakes(artifact);
});

test("Enter runs the query as it is while a value missing from the suggestions is selected", async () => {
  const { artifact } = await captureArtifact(async () => {
    const app = mountLogs('service = "api"', {
      completeQuery: () =>
        Promise.resolve({
          suggestions: [{ text: '"web"', start: 10, end: 10, kind: "value", detail: "2" }],
          field: null,
        }),
    });
    await userEvent.click(findBox('service = "api"').getByText("api"));
    await expect.element(page.getByRole("option")).toBeInTheDocument();
    await userEvent.keyboard("{Enter}");
    await expect.element(page.getByRole("listbox")).not.toBeInTheDocument();
    expect(readQuery(app)).toBe('service = "api"');

    await userEvent.click(findBox('service = "api"').getByText("api"));
    await userEvent.click(page.getByRole("option"));
    await expect.element(queryField).toHaveValue('service = "web"');
  });

  expectNoReactivityMistakes(artifact);
});

test("the cross of a box removes its expression and runs the rest", async () => {
  const { artifact } = await captureArtifact(async () => {
    const app = mountLogs(TWO_TERMS);
    await userEvent.click(page.getByRole("button", { name: "Remove level >= info" }));
    await expectQueryToRun(app, 'service = "api"');
    expect(listBoxes()).toEqual(["service = api"]);
  });

  expectNoReactivityMistakes(artifact);
});

test("the text of an expression stays in place when its box opens", async () => {
  const { artifact } = await captureArtifact(async () => {
    mountLogs(TWO_TERMS);
    const fieldName = findBox('service = "api"').getByText("service");
    await expect.element(fieldName).toBeInTheDocument();
    const closedLeft = readBox(fieldName).left;

    await userEvent.click(fieldName);
    await expect.element(queryField).toHaveValue('service = "api"');
    expect(readBox(queryField).left).toBeCloseTo(closedLeft, 1);
  });

  expectNoReactivityMistakes(artifact);
});

test("the clear button empties the query and runs it, and undo brings it back", async () => {
  const { artifact } = await captureArtifact(async () => {
    const app = mountLogs(TWO_TERMS);
    const clearButton = page.getByRole("button", { name: "Clear the query" });
    await userEvent.click(clearButton);
    await expect.poll(() => readQuery(app)).toBeNull();
    expect(listBoxes()).toEqual([]);
    await expect.element(clearButton).not.toBeInTheDocument();
    await expect.element(queryField).toHaveFocus();

    await userEvent.keyboard("{ControlOrMeta>}z{/ControlOrMeta}");
    expect(listBoxes()).toEqual(["level >= info", "service = api"]);
  });

  expectNoReactivityMistakes(artifact);
});

test("the arrow keys and Backspace open the boxes beside the caret", async () => {
  const { artifact } = await captureArtifact(async () => {
    mountLogs(TWO_TERMS);
    await expect.element(findBox('service = "api"')).toBeInTheDocument();
    await userEvent.click(queryField);
    await userEvent.keyboard("{Backspace}");
    await expect.element(queryField).toHaveValue('service = "api"');

    await userEvent.keyboard("{Home}{ArrowLeft}");
    await expect.element(queryField).toHaveValue("AND");
    expect(listBoxes()).toEqual(["level >= info", "service = api"]);

    await userEvent.keyboard("{Home}{ArrowLeft}");
    await expect.element(queryField).toHaveValue("level >= info");

    await userEvent.keyboard("{End}{End}");
    await expect.element(queryField).toHaveValue("");
    expect(listBoxes()).toEqual(["level >= info", "service = api"]);
  });

  expectNoReactivityMistakes(artifact);
});

test("select all takes the whole query, and undo brings it back", async () => {
  const { artifact } = await captureArtifact(async () => {
    const app = mountLogs(TWO_TERMS);
    await expect.element(findBox('service = "api"')).toBeInTheDocument();
    await userEvent.click(queryField);
    await userEvent.keyboard("{ControlOrMeta>}a{/ControlOrMeta}");
    await expect.element(queryField).toHaveValue(TWO_TERMS);

    await userEvent.keyboard("{Backspace}");
    await expect.element(queryField).toHaveValue("");
    expect(listBoxes()).toEqual([]);

    await userEvent.keyboard("{ControlOrMeta>}z{/ControlOrMeta}");
    await expect.element(queryField).toHaveValue(TWO_TERMS);
    await userEvent.keyboard("{Enter}");
    expect(readQuery(app)).toBe(TWO_TERMS);
  });

  expectNoReactivityMistakes(artifact);
});

test("Shift with an arrow shrinks a selection, and grows it past the box", async () => {
  const { artifact } = await captureArtifact(async () => {
    mountLogs(`${TWO_TERMS} AND a = 1`);
    await userEvent.click(findBox('service = "api"').getByText("api"));
    await userEvent.keyboard("{ArrowLeft}{Home}{Shift>}{ArrowRight>3/}{ArrowLeft}{/Shift}");
    await expect.element(queryField).toHaveValue('service = "api"');
    expect(readSelectedText()).toBe("se");

    await userEvent.keyboard("{End}{Shift>}{ArrowLeft>2/}{ArrowRight}{/Shift}");
    await expect.element(queryField).toHaveValue('service = "api"');
    expect(readSelectedText()).toBe('"');

    await userEvent.keyboard("{Home}{Shift>}{ArrowLeft>4/}{/Shift}");
    await expect.element(queryField).toHaveValue(`${TWO_TERMS} AND a = 1`);
    expect(readSelectedText()).toBe("AND ");
  });

  expectNoReactivityMistakes(artifact);
});

test("undo takes back the edits of two boxes one at a time", async () => {
  const { artifact } = await captureArtifact(async () => {
    mountLogs(TWO_TERMS);
    await userEvent.click(findBox('service = "api"').getByText("api"));
    await userEvent.keyboard("web");
    await userEvent.click(findBox("level >= info").getByText("info"));
    await userEvent.keyboard("warn");
    await expect.element(queryField).toHaveValue("level >= warn");

    await userEvent.keyboard("{ControlOrMeta>}z{/ControlOrMeta}");
    await expect.element(queryField).toHaveValue("level >= info");
    expect(listBoxes()).toEqual(["service = web"]);

    await userEvent.keyboard("{ControlOrMeta>}z{/ControlOrMeta}");
    await expect.element(queryField).toHaveValue('service = "api"');
    expect(listBoxes()).toEqual(["level >= info"]);
  });

  expectNoReactivityMistakes(artifact);
});

test("the suggestions close when another box opens", async () => {
  const { artifact } = await captureArtifact(async () => {
    const app = mountLogs(`${TWO_TERMS} `, {
      completeQuery: () =>
        Promise.resolve({
          suggestions: [{ text: "AND", start: 32, end: 32, kind: "keyword", detail: "" }],
          field: null,
        }),
    });
    await userEvent.click(queryField);
    await expect.element(page.getByRole("option")).toBeInTheDocument();
    await userEvent.click(findBox("level >= info"), { position: { x: 3, y: 10 } });
    await expect.element(queryField).toHaveValue("level >= info");
    await expect.element(page.getByRole("listbox")).not.toBeInTheDocument();

    await userEvent.keyboard("{Enter}");
    expect(readQuery(app)).toBe(`${TWO_TERMS} `);
    expect(listBoxes()).toEqual(["level >= info", "service = api"]);
  });

  expectNoReactivityMistakes(artifact);
});

test("text that an input method composes turns into boxes, and undo takes it back whole", async () => {
  const { artifact } = await captureArtifact(async () => {
    mountLogs("");
    await userEvent.click(queryField);
    await composeText("level = error ");
    await expect.element(queryField).toHaveValue("");
    expect(listBoxes()).toEqual(["level = error"]);

    await userEvent.keyboard("{ControlOrMeta>}z{/ControlOrMeta}");
    expect(listBoxes()).toEqual([]);
    await expect.element(queryField).toHaveValue("");
  });

  expectNoReactivityMistakes(artifact);
});

test("an open quote leaves the boxes after it in place", async () => {
  const { artifact } = await captureArtifact(async () => {
    mountLogs(TWO_TERMS);
    await userEvent.click(findBox("level >= info").getByText("info"));
    await userEvent.keyboard('"wa');
    await expect.element(queryField).toHaveValue('level >= "wa');
    expect(listBoxes()).toEqual(["service = api"]);
  });

  expectNoReactivityMistakes(artifact);
});

test("the boxes follow a removal while its answer loads", async () => {
  const logs = createHeldAnswers(toLogs([toLogLine("payment declined", "api", 9)]));

  const { artifact } = await captureArtifact(async () => {
    mountLogs(TWO_TERMS, { getLogs: (_query, signal) => logs.answer(signal) });
    await expect.element(page.getByText("payment declined")).toBeInTheDocument();
    await userEvent.click(page.getByRole("button", { name: "Remove level >= info" }));
    await expect.poll(() => logs.held.length).toBe(1);
    expect(listBoxes()).toEqual(["service = api"]);

    logs.releaseAll(toLogs([]));
    await expect.element(page.getByText("payment declined")).not.toBeInTheDocument();
  });

  expectNoReactivityMistakes(artifact);
});

test("on a phone the boxes wrap inside the screen", async () => {
  await switchToPhoneScreen();
  const longBody = "a long message that no phone has the width to show in one row";

  const { artifact } = await captureArtifact(async () => {
    mountLogs(`${TWO_TERMS} AND body ~ "${longBody}"`);
    await expect.element(findBox("level >= info")).toBeInTheDocument();
  });

  const longBox = readBox(page.getByRole("button", { name: /^Remove body/ }));
  expect(longBox.right).toBeLessThan(window.innerWidth);
  expect(longBox.top).toBeGreaterThan(readBox(findBox("level >= info")).bottom);
  expect(readBox(queryField).top).toBeLessThan(longBox.bottom);
  expectNoReactivityMistakes(artifact);
});

function mountLogs(query: string, endpoints: Partial<Api> = {}): MountedApp {
  const api = createFakeApi({
    getLogs: () => Promise.resolve(toLogs([toLogLine("payment declined", "api", 9)])),
    completeQuery: () => Promise.resolve({ suggestions: [], field: null }),
    ...endpoints,
  });
  return mountApp(api, `/logs?q=${encodeURIComponent(query)}`);
}

function findBox(expression: string) {
  return page.getByRole("button", { name: `Edit ${expression}`, exact: true });
}

function readSelectedText(): string {
  const input = queryField.element();
  if (!(input instanceof HTMLInputElement)) throw new Error("the query field is no input");
  return input.value.slice(input.selectionStart ?? 0, input.selectionEnd ?? 0);
}

async function composeText(text: string) {
  await cdp().send("Input.imeSetComposition", { text: text.slice(0, 1), ...toCaretAt(1) });
  await cdp().send("Input.imeSetComposition", { text, ...toCaretAt(text.length) });
  await cdp().send("Input.insertText", { text });
}

function toCaretAt(index: number) {
  return { selectionStart: index, selectionEnd: index };
}

function listBoxes(): string[] {
  return page
    .getByRole("button", { name: /^Remove / })
    .elements()
    .map((element) =>
      Array.from(element.previousElementSibling?.children ?? [], (part) => part.textContent).join(
        " ",
      ),
    );
}

function readQuery(app: MountedApp): string | null {
  return new URL(app.history.get(), "http://otelo").searchParams.get("q");
}

async function expectQueryToRun(app: MountedApp, query: string) {
  await expect.poll(() => readQuery(app)).toBe(query);
}
