export interface QueryRange {
  readonly start: number;
  readonly end: number;
}

export type FindExpressions = (query: string) => ReadonlyArray<QueryRange>;

// The query around the part that the text field holds.
export interface QuerySplit {
  readonly before: string;
  readonly edited: string;
  readonly after: string;
}

export interface QueryEdit {
  readonly split: QuerySplit;
  // UTF-16 code units from the start of `split.edited`.
  readonly selectionStart: number;
  readonly selectionEnd: number;
}

export interface QuerySegment extends QueryRange {
  readonly kind: "expression" | "connector";
  readonly text: string;
}

export function joinSplit(split: QuerySplit): string {
  return split.before + split.edited + split.after;
}

export function splitAtRange(query: string, range: QueryRange): QuerySplit {
  return {
    before: query.slice(0, range.start),
    edited: query.slice(range.start, range.end),
    after: query.slice(range.end),
  };
}

export function splitAtTail(query: string, findExpressions: FindExpressions): QuerySplit {
  const lastEnd = findExpressions(query).at(-1)?.end;
  const start = lastEnd === undefined ? 0 : skipSeparator(query, lastEnd);
  return splitAtRange(query, { start, end: query.length });
}

export function replaceEdited(split: QuerySplit, edited: string): QuerySplit {
  const { before, after } = split;
  if (edited === "") return { before, edited, after };
  return {
    before:
      before === "" || /[\s(]$/.test(before) || /^[\s),]/.test(edited) ? before : `${before} `,
    edited,
    after: after === "" || /^[\s),]/.test(after) || /[\s(]$/.test(edited) ? after : ` ${after}`,
  };
}

// An expression that the caret touches may still grow, so it stays in the text field, alone.
export function closeFinishedExpressions(
  edit: QueryEdit,
  findExpressions: FindExpressions,
): QueryEdit {
  const { before, edited, after } = edit.split;
  const caret = edit.selectionEnd;
  const expressions = findExpressions(edited);
  const touched = expressions.find(({ start, end }) => start <= caret && caret <= end);
  if (touched) {
    const {
      before: closedBefore,
      edited: open,
      after: closedAfter,
    } = splitAtRange(edited, touched);
    return {
      split: { before: before + closedBefore, edited: open, after: closedAfter + after },
      selectionStart: caret - touched.start,
      selectionEnd: caret - touched.start,
    };
  }
  const lastEndBefore = expressions.findLast((expression) => expression.end < caret)?.end;
  const firstStartAfter = expressions.find((expression) => expression.start > caret)?.start;
  const start = lastEndBefore === undefined ? 0 : skipSeparator(edited, lastEndBefore);
  const end =
    firstStartAfter === undefined
      ? edited.length
      : Math.max(start, skipSeparatorBackwards(edited, firstStartAfter));
  return {
    split: {
      before: before + edited.slice(0, start),
      edited: edited.slice(start, end),
      after: edited.slice(end) + after,
    },
    selectionStart: caret - start,
    selectionEnd: caret - start,
  };
}

// `textStart` is where the text starts in the whole query, which the segments are placed in.
export function listSegments(
  text: string,
  findExpressions: FindExpressions,
  textStart = 0,
): QuerySegment[] {
  const segments: QuerySegment[] = [];
  const pushSegment = (kind: QuerySegment["kind"], start: number, end: number) => {
    const untrimmed = text.slice(start, end);
    const trimmed = untrimmed.trim();
    if (trimmed === "") return;
    const segmentStart = textStart + start + untrimmed.indexOf(trimmed);
    segments.push({
      kind,
      text: trimmed,
      start: segmentStart,
      end: segmentStart + trimmed.length,
    });
  };
  let previousEnd = 0;
  for (const { start, end } of findExpressions(text)) {
    pushSegment("connector", previousEnd, start);
    pushSegment("expression", start, end);
    previousEnd = end;
  }
  pushSegment("connector", previousEnd, text.length);
  return segments;
}

export function splitAtPreviousSegment(
  split: QuerySplit,
  findExpressions: FindExpressions,
): QuerySplit | undefined {
  const previous = listSegments(split.before, findExpressions).at(-1);
  return previous && splitAtRange(joinSplit(split), previous);
}

export function splitAtNextSegment(
  split: QuerySplit,
  findExpressions: FindExpressions,
): QuerySplit | undefined {
  const query = joinSplit(split);
  const afterStart = split.before.length + split.edited.length;
  const next = listSegments(split.after, findExpressions, afterStart)[0];
  if (next) return splitAtRange(query, next);
  const tail = splitAtTail(query, findExpressions);
  return tail.before.length > split.before.length ? tail : undefined;
}

function skipSeparator(text: string, index: number): number {
  return /\s/.test(text.charAt(index)) ? index + 1 : index;
}

function skipSeparatorBackwards(text: string, index: number): number {
  return /\s/.test(text.charAt(index - 1)) ? index - 1 : index;
}
