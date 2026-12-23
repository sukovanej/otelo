import { describe, expect, test } from "vitest";

import {
  addTerm,
  findFieldTerm,
  quoteString,
  replaceFieldTerm,
  writeFieldTerm,
  unquoteString,
  writeAttributeField,
  writeLiteral,
  writeResourceField,
  writeTemplateTerm,
} from "../src/query";

describe("writeAttributeField", () => {
  test("writes a plain key as it is", () => {
    expect(writeAttributeField("http.route")).toBe("http.route");
    expect(writeAttributeField("město")).toBe("město");
  });

  test("prefixes a key that reads as something else", () => {
    expect(writeAttributeField("level")).toBe("attr.level");
    expect(writeAttributeField("duration")).toBe("attr.duration");
    expect(writeAttributeField("resource.x")).toBe("attr.resource.x");
    expect(writeAttributeField("OR")).toBe("attr.OR");
  });

  test("puts any other key in backticks", () => {
    expect(writeAttributeField("odd key")).toBe("`odd key`");
    expect(writeAttributeField("7up")).toBe("`7up`");
  });
});

test("writeResourceField names only the keys the lexer reads as one word", () => {
  expect(writeResourceField("host.name")).toBe("resource.host.name");
  expect(writeResourceField("odd key")).toBeUndefined();
});

test("quoteString escapes what the lexer unescapes", () => {
  expect(quoteString('say "hi"\\\n\t')).toBe('"say \\"hi\\"\\\\\\n\\t"');
});

test("writeLiteral writes scalars and skips the rest", () => {
  expect(writeLiteral("/matches")).toBe('"/matches"');
  expect(writeLiteral(200)).toBe("200");
  expect(writeLiteral(true)).toBe("true");
  expect(writeLiteral(null)).toBeUndefined();
  expect(writeLiteral([1])).toBeUndefined();
  expect(writeLiteral({ a: 1 })).toBeUndefined();
});

describe("addTerm", () => {
  test("joins with AND", () => {
    expect(addTerm("", "a = 1")).toBe("a = 1");
    expect(addTerm("  b = 2 ", "a = 1")).toBe("b = 2 AND a = 1");
  });

  test("keeps a query that ends in the term", () => {
    expect(addTerm("b = 2 AND a = 1", "a = 1")).toBe("b = 2 AND a = 1");
  });

  test("wraps a query with a top-level OR", () => {
    expect(addTerm("a = 1 or b = 2", "c = 3")).toBe("(a = 1 or b = 2) AND c = 3");
    expect(addTerm("(a = 1 OR b = 2)", "c = 3")).toBe("(a = 1 OR b = 2) AND c = 3");
    expect(addTerm('body ~ "this or that"', "c = 3")).toBe('body ~ "this or that" AND c = 3');
    expect(addTerm("color = 1", "c = 3")).toBe("color = 1 AND c = 3");
  });
});

test("writeTemplateTerm keeps the words without placeholders", () => {
  expect(writeTemplateTerm("payment <num> failed for user=<num> after <num>ms")).toBe(
    'body ~ "payment failed for after"',
  );
  expect(writeTemplateTerm("<num> <uuid>")).toBeUndefined();
});

test("unquoteString reads back what quoteString writes", () => {
  const text = 'say "hi"\\\n\t';
  expect(unquoteString(quoteString(text))).toBe(text);
  expect(unquoteString("api")).toBe("api");
});

describe("findFieldTerm", () => {
  test("reads the operator and the value", () => {
    expect(findFieldTerm('level>=warn AND service = "a b"', "service", ["="])).toMatchObject({
      operator: "=",
      values: ["a b"],
    });
    expect(findFieldTerm("level>=warn", "level", ["=", ">="])).toMatchObject({
      operator: ">=",
      values: ["warn"],
    });
  });

  test("reads each value of a list", () => {
    const query = 'a = 1 AND service in ("api", worker) AND b = 2';
    const term = findFieldTerm(query, "service", ["in", "="]);
    expect(term?.values).toEqual(["api", "worker"]);
    expect(replaceFieldTerm(query, term, 'service = "api"')).toBe(
      'a = 1 AND service = "api" AND b = 2',
    );
    expect(findFieldTerm('service in ("api"', "service", ["in"])).toBeUndefined();
    expect(findFieldTerm("service in ()", "service", ["in"])).toBeUndefined();
  });

  test("skips a term that some matches do not meet", () => {
    expect(findFieldTerm("error = true or level = info", "error", ["="])).toBeUndefined();
    expect(findFieldTerm("(error = true or a = 1) AND b = 2", "error", ["="])).toBeUndefined();
    expect(findFieldTerm("not error = true", "error", ["="])).toBeUndefined();
    expect(findFieldTerm('service != "api"', "service", ["="])).toBeUndefined();
    expect(findFieldTerm('body ~ "error = true"', "error", ["="])).toBeUndefined();
  });
});

test("writeFieldTerm lists several values, compares one, and writes none for none", () => {
  expect(writeFieldTerm("level", ["warn", "error"])).toBe("level in (warn, error)");
  expect(writeFieldTerm("level", ["warn"])).toBe("level = warn");
  expect(writeFieldTerm("level", [])).toBeUndefined();
});

describe("replaceFieldTerm", () => {
  test("adds a term the query lacks", () => {
    expect(replaceError("", "error = true")).toBe("error = true");
    expect(replaceError("a = 1", "error = true")).toBe("a = 1 AND error = true");
    expect(replaceError("a = 1 or error = true", "error = true")).toBe(
      "(a = 1 or error = true) AND error = true",
    );
  });

  test("replaces the term in its place", () => {
    expect(replaceError("a = 1 AND error = false AND b = 2", "error = true")).toBe(
      "a = 1 AND error = true AND b = 2",
    );
  });

  test("removes the term with the AND that joins it", () => {
    expect(replaceError("error = true", undefined)).toBe("");
    expect(replaceError("a = 1 AND error = true AND b = 2", undefined)).toBe("a = 1 AND b = 2");
    expect(replaceError("a = 1 and error = true", undefined)).toBe("a = 1");
    expect(replaceError("error = true AND a = 1", undefined)).toBe("a = 1");
    expect(replaceError("a = 1 and error = true and b = 2", undefined)).toBe("a = 1 and b = 2");
    expect(replaceError("(a = 1 or b = 2) AND error = true", undefined)).toBe("(a = 1 or b = 2)");
    expect(replaceError("a = 1", undefined)).toBe("a = 1");
  });
});

function replaceError(query: string, newTerm: string | undefined): string {
  return replaceFieldTerm(query, findFieldTerm(query, "error", ["="]), newTerm);
}
