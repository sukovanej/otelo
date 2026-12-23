import { expect, test } from "vitest";

import { type QueryToken, splitIntoBoxParts, splitIntoPieces } from "../src/highlight";

test("splitIntoPieces keeps the text between the tokens and after them", () => {
  const field: QueryToken = { start: 1, end: 2, kind: "field" };
  const operator: QueryToken = { start: 3, end: 4, kind: "operator" };
  const number: QueryToken = { start: 6, end: 7, kind: "number" };
  expect(splitIntoPieces(" a =  1 ", [field, operator, number])).toEqual([
    { text: " ", token: undefined },
    { text: "a", token: field },
    { text: " ", token: undefined },
    { text: "=", token: operator },
    { text: "  ", token: undefined },
    { text: "1", token: number },
    { text: " ", token: undefined },
  ]);
});

test("splitIntoPieces of a text without tokens is the text", () => {
  expect(splitIntoPieces("  ", [])).toEqual([{ text: "  ", token: undefined }]);
  expect(splitIntoPieces("", [])).toEqual([]);
});

test("splitIntoBoxParts drops the parentheses and the quotes", () => {
  const field: QueryToken = { start: 0, end: 1, kind: "field" };
  const keyword: QueryToken = { start: 2, end: 4, kind: "keyword" };
  const open: QueryToken = { start: 5, end: 6, kind: "punctuation" };
  const first: QueryToken = { start: 6, end: 9, kind: "string" };
  const comma: QueryToken = { start: 9, end: 10, kind: "punctuation" };
  const empty: QueryToken = { start: 11, end: 13, kind: "string" };
  const close: QueryToken = { start: 13, end: 14, kind: "punctuation" };
  expect(
    splitIntoBoxParts('a in ("b", "")', [field, keyword, open, first, comma, empty, close]),
  ).toEqual([
    { text: "a", token: field, spaced: false },
    { text: "in", token: keyword, spaced: true },
    { text: "b", token: first, spaced: true },
    { text: ",", token: comma, spaced: false },
    { text: '""', token: empty, spaced: true },
  ]);
});
