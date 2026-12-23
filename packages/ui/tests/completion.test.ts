import { describe, expect, test } from "vitest";

import {
  applySuggestion,
  findPreferredSuggestionIndex,
  type Suggestion,
  toChars,
  toUtf16,
} from "../src/completion";

test("toChars and toUtf16 count a character outside the BMP once", () => {
  const text = "a😀b";
  expect(toChars(text, 3)).toBe(2);
  expect(toUtf16(text, 2)).toBe(3);
  expect(toUtf16(text, 9)).toBe(text.length);
});

describe("applySuggestion", () => {
  test("replaces the word at the cursor", () => {
    const next = applySuggestion("http.ro", {
      text: "http.route",
      start: 0,
      end: 7,
      kind: "field",
      detail: null,
    });
    expect(next).toEqual({ text: "http.route", cursor: 10 });
  });

  test("keeps the text that follows", () => {
    const next = applySuggestion('x = "/l" and y = 1', {
      text: '"/languages"',
      start: 4,
      end: 8,
      kind: "value",
      detail: "40",
    });
    expect(next).toEqual({ text: 'x = "/languages" and y = 1', cursor: 16 });
    expect(
      applySuggestion("a in (x)", { text: "y", start: 6, end: 7, kind: "value", detail: null })
        .text,
    ).toBe("a in (y)");
  });

  test("counts characters, not UTF-16 code units", () => {
    const next = applySuggestion("😀 = ", {
      text: '"x"',
      start: 4,
      end: 4,
      kind: "value",
      detail: null,
    });
    expect(next).toEqual({ text: '😀 = "x"', cursor: 8 });
  });
});

test("findPreferredSuggestionIndex prefers the word as typed, then the first suggestion", () => {
  expect(findPreferredSuggestionIndex("service = ap", listServicesUpTo(12))).toBe(0);
  expect(findPreferredSuggestionIndex("service = api", listServicesUpTo(13))).toBe(1);
  expect(findPreferredSuggestionIndex('service = "api', listServicesUpTo(14))).toBe(1);
  expect(findPreferredSuggestionIndex("service = ", listServicesUpTo(10))).toBe(0);
});

function listServicesUpTo(end: number): Suggestion[] {
  return ['"api-gateway"', '"api"'].map((text) => ({
    text,
    start: 10,
    end,
    kind: "value",
    detail: null,
  }));
}
