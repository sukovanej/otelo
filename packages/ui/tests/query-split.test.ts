import { expect, test } from "vitest";

import {
  closeFinishedExpressions,
  joinSplit,
  listSegments,
  type QueryRange,
  type QuerySplit,
  replaceEdited,
  splitAtNextSegment,
  splitAtPreviousSegment,
  splitAtTail,
} from "../src/query-split";

test("splitAtTail edits what follows the last expression", () => {
  expect(splitAtTail("a=1 AND b=2 AND c", findExpressions)).toEqual(
    toSplit("a=1 AND b=2 ", "AND c", ""),
  );
  expect(splitAtTail("a=1", findExpressions)).toEqual(toSplit("a=1", "", ""));
  expect(splitAtTail("a", findExpressions)).toEqual(toSplit("", "a", ""));
});

test("replaceEdited puts a space between a word and the expressions beside it", () => {
  expect(replaceEdited(toSplit("a=1", "", ""), "or")).toEqual(toSplit("a=1 ", "or", ""));
  expect(replaceEdited(toSplit("a=1", "", " b=2"), "or")).toEqual(toSplit("a=1 ", "or", " b=2"));
  expect(replaceEdited(toSplit("(", "a", ")"), "b")).toEqual(toSplit("(", "b", ")"));
  expect(replaceEdited(toSplit("(a=1", "", ""), ")")).toEqual(toSplit("(a=1", ")", ""));
  expect(replaceEdited(toSplit("a=1", "x", ""), "")).toEqual(toSplit("a=1", "", ""));
});

test("closeFinishedExpressions leaves the expression at the caret open", () => {
  expect(closeAtCaret("a=1 or b=2|")).toEqual(["a=1 or ", "b=2|", ""]);
  expect(closeAtCaret("a=1 |")).toEqual(["a=1 ", "|", ""]);
  expect(closeAtCaret("(a=1)|")).toEqual(["(a=1", ")|", ""]);
  expect(closeAtCaret("a=1 or | and b=2")).toEqual(["a=1 ", "or | and", " b=2"]);
  expect(closeAtCaret("|a=1 and b=2")).toEqual(["", "|a=1", " and b=2"]);
});

test("the segments beside the edited text open one after another", () => {
  const tail = splitAtTail("a=1 or b=2", findExpressions);
  const last = splitAtPreviousSegment(tail, findExpressions);
  expect(last).toEqual(toSplit("a=1 or ", "b=2", ""));
  const connector = last && splitAtPreviousSegment(last, findExpressions);
  expect(connector).toEqual(toSplit("a=1 ", "or", " b=2"));
  expect(connector && splitAtNextSegment(connector, findExpressions)).toEqual(last);
  expect(last && splitAtNextSegment(last, findExpressions)).toEqual(tail);
  expect(splitAtNextSegment(tail, findExpressions)).toBeUndefined();
  expect(splitAtPreviousSegment(toSplit("", "a", ""), findExpressions)).toBeUndefined();
});

test("listSegments places the segments in the whole query", () => {
  expect(listSegments(" or b=2 ", findExpressions, 3)).toEqual([
    { kind: "connector", text: "or", start: 4, end: 6 },
    { kind: "expression", text: "b=2", start: 7, end: 10 },
  ]);
});

function findExpressions(query: string): QueryRange[] {
  return Array.from(query.matchAll(/\w+=\w+/g), (match) => ({
    start: match.index,
    end: match.index + match[0].length,
  }));
}

function toSplit(before: string, edited: string, after: string): QuerySplit {
  return { before, edited, after };
}

function closeAtCaret(markedText: string): [string, string, string] {
  const caret = markedText.indexOf("|");
  const text = markedText.replace("|", "");
  const { split, selectionEnd } = closeFinishedExpressions(
    { split: toSplit("", text, ""), selectionStart: caret, selectionEnd: caret },
    findExpressions,
  );
  expect(joinSplit(split)).toBe(text);
  const markedEdited = `${split.edited.slice(0, selectionEnd)}|${split.edited.slice(selectionEnd)}`;
  return [split.before, markedEdited, split.after];
}
