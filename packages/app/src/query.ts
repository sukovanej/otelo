import type { AttributeValue } from "@otelo/api";
import type { QueryRange } from "@otelo/ui";

import { isKeyword, isWordChar, lexQuery, type Token, type TokenType } from "./lexer";

const BUILTIN_FIELD_NAMES = new Set([
  "service",
  "level",
  "body",
  "trace_id",
  "span_id",
  "name",
  "kind",
  "status",
  "error",
  "duration",
  "root",
  "unit",
]);

const VALUE_TOKEN_TYPES: ReadonlySet<TokenType> = new Set(["word", "string", "number"]);

type FieldOperator = "=" | ">=" | "in";

export interface FieldTerm {
  readonly operator: FieldOperator;
  readonly values: ReadonlyArray<string>;
  readonly start: number;
  readonly end: number;
}

// Follows `Display for Field` and `quote` in crates/query/src/lib.rs.
export function writeAttributeField(key: string): string {
  if (!isBareWord(key)) return `\`${key}\``;
  if (
    key.startsWith("resource.") ||
    key.startsWith("attr.") ||
    isKeyword(key) ||
    BUILTIN_FIELD_NAMES.has(key)
  ) {
    return `attr.${key}`;
  }
  return key;
}

export function writeResourceField(key: string): string | undefined {
  return Array.from(key).every(isWordChar) && key !== "" ? `resource.${key}` : undefined;
}

export function quoteString(text: string): string {
  const escaped = text
    .replace(/[\\"]/g, (char) => `\\${char}`)
    .replace(/\n/g, "\\n")
    .replace(/\t/g, "\\t");
  return `"${escaped}"`;
}

export function unquoteString(literal: string): string {
  if (!/^["']/.test(literal)) return literal;
  return literal
    .slice(1, -1)
    .replace(/\\([^])/g, (_, char: string) => (char === "n" ? "\n" : char === "t" ? "\t" : char));
}

export function writeLiteral(value: AttributeValue): string | undefined {
  if (typeof value === "string") return quoteString(value);
  if (typeof value === "number") return Number.isFinite(value) ? String(value) : undefined;
  if (typeof value === "boolean") return String(value);
  return undefined;
}

export function addTerm(query: string, term: string): string {
  const current = query.trim();
  if (current === "") return term;
  if (current === term || current.endsWith(` ${term}`)) return current;
  return appendTerm(current, term);
}

// Finds only a term that every match has to meet, so none beside an OR, in parentheses, or
// after a NOT.
export function findFieldTerm(
  query: string,
  field: string,
  operators: ReadonlyArray<FieldOperator>,
): FieldTerm | undefined {
  if (hasTopLevelOr(query)) return undefined;
  const readToken = (token: Token | undefined) => token && query.slice(token.start, token.end);
  const tokens = lexQuery(query);
  let depth = 0;
  for (const [index, token] of tokens.entries()) {
    if (token.type === "(") depth++;
    else if (token.type === ")") depth = Math.max(0, depth - 1);
    if (depth > 0 || token.type !== "word" || readToken(token) !== field) continue;
    if (readToken(tokens[index - 1])?.toLowerCase() === "not") continue;
    const writtenOperator = readToken(tokens[index + 1])?.toLowerCase();
    const operator = operators.find((known) => known === writtenOperator);
    if (!operator) continue;
    const valueTokens =
      operator === "in"
        ? listTokensOfOpenList(tokens.slice(index + 2))
        : tokens.slice(index + 2, index + 3);
    const lastToken = operator === "in" ? tokens[index + 3 + valueTokens.length] : valueTokens[0];
    const values = valueTokens.filter((valueToken) => valueToken.type !== ",");
    if (
      !lastToken ||
      values.length === 0 ||
      !values.every((valueToken) => VALUE_TOKEN_TYPES.has(valueToken.type))
    ) {
      continue;
    }
    return {
      operator,
      values: values.map((valueToken) =>
        unquoteString(query.slice(valueToken.start, valueToken.end)),
      ),
      start: token.start,
      end: lastToken.end,
    };
  }
  return undefined;
}

export function writeFieldTerm(field: string, literals: ReadonlyArray<string>): string | undefined {
  if (literals.length === 0) return undefined;
  return literals.length === 1
    ? `${field} = ${literals.join("")}`
    : `${field} in (${literals.join(", ")})`;
}

export function replaceFieldTerm(
  query: string,
  shownTerm: FieldTerm | undefined,
  newTerm: string | undefined,
): string {
  if (!shownTerm) return newTerm === undefined ? query : appendTerm(query.trim(), newTerm);
  if (newTerm === undefined) return removeExpression(query, shownTerm);
  return query.slice(0, shownTerm.start) + newTerm + query.slice(shownTerm.end);
}

export function findExpressions(query: string): QueryRange[] {
  const tokens = lexQuery(query);
  const expressions: QueryRange[] = [];
  let index = 0;
  while (index < tokens.length) {
    const start = tokens[index]?.start ?? 0;
    const tokenCount = countExpressionTokens(query, tokens.slice(index));
    const end = tokens[index + tokenCount - 1]?.end;
    if (tokenCount > 0 && end !== undefined) expressions.push({ start, end });
    index += Math.max(1, tokenCount);
  }
  return expressions;
}

// Takes along each NOT and each pair of parentheses that holds nothing else, and the AND or OR
// that joins the expression. AND binds tighter, so between the two it is the one to go.
export function removeExpression(query: string, expression: QueryRange): string {
  const tokens = lexQuery(query);
  const readWord = (index: number) => {
    const token = tokens[index];
    return token && query.slice(token.start, token.end).toLowerCase();
  };
  let first = tokens.findIndex((token) => token.start >= expression.start);
  let last = tokens.findLastIndex((token) => token.end <= expression.end);
  for (;;) {
    if (readWord(first - 1) === "not") {
      first--;
    } else if (readWord(first - 1) === "(" && readWord(last + 1) === ")") {
      first--;
      last++;
    } else {
      break;
    }
  }
  const joinedBefore = readWord(first - 1);
  const joinedAfter = readWord(last + 1);
  if (joinedAfter === "and" || (joinedAfter === "or" && joinedBefore !== "and")) last++;
  else if (joinedBefore === "and" || joinedBefore === "or") first--;
  const before = query.slice(0, tokens[first]?.start).trimEnd();
  const after = query.slice(tokens[last]?.end).trimStart();
  const touching = before.endsWith("(") || after.startsWith(")");
  return `${before}${touching ? "" : " "}${after}`.trim();
}

export function removeFieldTerm(
  query: string,
  field: string,
  operators: ReadonlyArray<FieldOperator>,
): string {
  return replaceFieldTerm(query, findFieldTerm(query, field, operators), undefined);
}

// The words match with full-text search, so the term can also find lines of
// other templates with the same words.
export function writeTemplateTerm(template: string): string | undefined {
  const words = template
    .split(/\s+/)
    .filter((word) => word !== "" && !/<(num|str|uuid|hex)>/.test(word))
    .filter((word) => /[\p{L}\p{N}]/u.test(word));
  return words.length === 0 ? undefined : `body ~ ${quoteString(words.join(" "))}`;
}

function appendTerm(query: string, term: string): string {
  if (query === "") return term;
  return hasTopLevelOr(query) ? `(${query}) AND ${term}` : `${query} AND ${term}`;
}

function countExpressionTokens(query: string, tokens: ReadonlyArray<Token>): number {
  const readWord = (token: Token | undefined) =>
    token && query.slice(token.start, token.end).toLowerCase();
  const isField = (token: Token | undefined) =>
    token?.type === "backticked" ||
    (token?.type === "word" && !/^[-0-9]|^(and|or|not)$/i.test(readWord(token) ?? ""));
  const isValue = (token: Token | undefined) =>
    token !== undefined && VALUE_TOKEN_TYPES.has(token.type) && !isKeyword(readWord(token) ?? "");

  const [first, second, third, fourth] = tokens;
  if (readWord(first) === "has" && second?.type === "(") {
    return isField(third) && fourth?.type === ")" ? 4 : 0;
  }
  if (!isField(first)) return 0;
  if (second?.type === "operator") return isValue(third) ? 3 : 0;
  if (readWord(second) !== "in") return 0;
  const listTokens = listTokensOfOpenList(tokens.slice(2));
  const isWellFormed =
    listTokens.length % 2 === 1 &&
    listTokens.every((token, index) => (index % 2 === 0 ? isValue(token) : token.type === ","));
  return isWellFormed ? listTokens.length + 4 : 0;
}

function listTokensOfOpenList(tokens: ReadonlyArray<Token>): ReadonlyArray<Token> {
  const closeIndex = tokens.findIndex((token) => token.type === ")");
  return tokens[0]?.type === "(" && closeIndex > 0 ? tokens.slice(1, closeIndex) : [];
}

function isBareWord(key: string): boolean {
  const [first, ...rest] = Array.from(key);
  return first !== undefined && /[\p{Alphabetic}_@]/u.test(first) && rest.every(isWordChar);
}

function hasTopLevelOr(query: string): boolean {
  let depth = 0;
  for (const { type, start, end } of lexQuery(query)) {
    if (type === "(") depth++;
    else if (type === ")") depth = Math.max(0, depth - 1);
    else if (type === "word" && depth === 0 && query.slice(start, end).toLowerCase() === "or") {
      return true;
    }
  }
  return false;
}
