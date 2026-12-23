export interface Suggestion {
  readonly text: string;
  // Characters, not UTF-16 code units.
  readonly start: number;
  readonly end: number;
  readonly kind: string;
  readonly detail: string | null;
}

export const toChars = (text: string, utf16Index: number) =>
  Array.from(text.slice(0, utf16Index)).length;

export function toUtf16(text: string, charIndex: number): number {
  let utf16Index = 0;
  let charCount = 0;
  for (const char of text) {
    if (charCount === charIndex) break;
    utf16Index += char.length;
    charCount++;
  }
  return utf16Index;
}

interface AppliedSuggestion {
  readonly text: string;
  readonly cursor: number;
}

export function applySuggestion(text: string, suggestion: Suggestion): AppliedSuggestion {
  const start = toUtf16(text, suggestion.start);
  const end = toUtf16(text, suggestion.end);
  return {
    text: text.slice(0, start) + suggestion.text + text.slice(end),
    cursor: start + suggestion.text.length,
  };
}

// The typed word can be a shorter name than the most common one that starts with it.
export function findPreferredSuggestionIndex(
  text: string,
  suggestions: ReadonlyArray<Suggestion>,
): number {
  const index = suggestions.findIndex((suggestion) => {
    const typedWord = text.slice(toUtf16(text, suggestion.start), toUtf16(text, suggestion.end));
    return typedWord !== "" && stripQuotes(typedWord) === stripQuotes(suggestion.text);
  });
  return Math.max(0, index);
}

export function findSuggestionIndexOfWord(
  word: string,
  suggestions: ReadonlyArray<Suggestion>,
): number {
  return suggestions.findIndex((suggestion) => stripQuotes(suggestion.text) === stripQuotes(word));
}

function stripQuotes(word: string): string {
  return word.replace(/^["']|["']$/g, "");
}
