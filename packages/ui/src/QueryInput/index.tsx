import type { JSX } from "@solidjs/web";
import { createEffect, createSignal, flush, latest, onCleanup, Show } from "solid-js";

import { CloseIcon, SearchIcon } from "@otelo/icons";

import { measureCaretX } from "../caret";
import { control, cx, plain } from "../classes";
import {
  applySuggestion,
  findPreferredSuggestionIndex,
  findSuggestionIndexOfWord,
  type Suggestion,
  toChars,
  toUtf16,
} from "../completion";
import { type QueryToken, splitIntoPieces } from "../highlight";
import { isRedoShortcut, isShortcut, moveListIndex, toListStep } from "../keys";
import { createQueryHistory } from "../query-history";
import {
  closeFinishedExpressions,
  type FindExpressions,
  joinSplit,
  listSegments,
  type QueryEdit,
  type QueryRange,
  type QuerySegment,
  type QuerySplit,
  replaceEdited,
  splitAtNextSegment,
  splitAtPreviousSegment,
  splitAtRange,
  splitAtTail,
} from "../query-split";
import QueryInputColors from "./query-input-colors";
import QueryInputHelp from "./query-input-help";
import QueryInputSegments from "./query-input-segments";
import QueryInputSuggestions, {
  SUGGESTION_LIST_ID,
  toSuggestionId,
} from "./query-input-suggestions";

const COMPLETE_DELAY_MS = 60;

const FRAME_SIZES: Record<QueryInputSize, string> = {
  md: "min-h-8 px-2 py-0.5 pointer-coarse:min-h-10 pointer-coarse:py-[3px]",
  lg: "min-h-10.5 px-3 py-[7px] pointer-coarse:min-h-11 pointer-coarse:py-[5px]",
};

const ROW_HEIGHT = "h-6.5 pointer-coarse:h-8";

const FIELD_TEXT = "leading-6.5 max-md:text-[16px] pointer-coarse:leading-8";

type QueryInputSize = "md" | "lg";

type HighlightQuery = (query: string) => QueryToken[];

type CompleteQuery = (
  query: string,
  cursorInChars: number,
  signal: AbortSignal,
) => Promise<Suggestion[]>;

type DrawCard = () => JSX.Element;

type DescribeToken = (
  query: string,
  token: QueryToken,
  signal: AbortSignal,
) => Promise<DrawCard | undefined>;

interface PointedToken {
  readonly text: string;
  readonly token: QueryToken;
  readonly element: Element;
}

interface QueryAtCaret {
  readonly split: QuerySplit;
  readonly caretInEdited: number;
  readonly selectedWord: string;
}

interface OpenHelp {
  readonly left: number;
  readonly drawCard: DrawCard;
}

interface QueryInputProps {
  readonly value: string;
  readonly highlight: HighlightQuery;
  readonly findExpressions: FindExpressions;
  readonly removeExpression: (query: string, expression: QueryRange) => string;
  readonly complete: CompleteQuery;
  readonly help: DescribeToken;
  readonly onInput: (query: string) => void;
  readonly onSubmit: () => void;
  readonly label?: string;
  readonly size?: QueryInputSize;
  readonly ref?: (input: HTMLInputElement) => void;
}

export default function QueryInput(props: QueryInputProps) {
  let frame!: HTMLDivElement;
  let input!: HTMLInputElement;
  let pieceElements!: HTMLDivElement;
  let listbox: HTMLUListElement | undefined;
  const [suggestions, setSuggestions] = createSignal<Suggestion[]>([]);
  const [listOpen, setListOpen] = createSignal(false);
  const [activeIndex, setActiveIndex] = createSignal(0);
  const [listLeft, setListLeft] = createSignal(0);
  const [scrollLeft, setScrollLeft] = createSignal(0);
  const [openHelp, setOpenHelp] = createSignal<OpenHelp>();
  const [writtenSplit, setWrittenSplit] = createSignal<QuerySplit>({
    before: "",
    edited: "",
    after: "",
  });
  const history = createQueryHistory();
  let completeTimer: ReturnType<typeof setTimeout> | undefined;
  let completeController: AbortController | undefined;
  let completedWordStart: number | undefined;
  let suggestedQuery: string | undefined;
  let helpController: AbortController | undefined;
  let pointedElement: Element | undefined;
  let caretAfterWordInput: number | undefined;

  // A query set from outside starts out with all its finished expressions in boxes.
  const split = () => {
    const written = latest(writtenSplit);
    return joinSplit(written) === props.value
      ? written
      : splitAtTail(props.value, props.findExpressions);
  };
  const coloredPieces = () => splitIntoPieces(split().edited, props.highlight(split().edited));
  const isEditingOneExpression = () => {
    const { edited } = split();
    const [first] = props.findExpressions(edited);
    return first?.start === 0 && first.end === edited.length;
  };
  const segmentsBefore = () => listSegments(split().before, props.findExpressions);
  const segmentsAfter = () => {
    const { before, edited, after } = split();
    return listSegments(after, props.findExpressions, before.length + edited.length);
  };
  const listShown = () => listOpen() && !openHelp();

  const followScroll = () => {
    setScrollLeft(input.scrollLeft);
  };
  // A value set from outside scrolls the input without an event.
  createEffect(() => split().edited, followScroll);

  const readEdit = (): QueryEdit => ({
    split: split(),
    selectionStart: input.selectionStart ?? input.value.length,
    selectionEnd: input.selectionEnd ?? input.value.length,
  });

  const writeSplit = (next: QuerySplit) => {
    const query = joinSplit(next);
    const changesQuery = query !== props.value;
    setWrittenSplit(next);
    if (changesQuery) props.onInput(query);
    flush();
  };

  const applyEdit = (edit: QueryEdit) => {
    caretAfterWordInput = undefined;
    writeSplit(edit.split);
    if (input.value !== edit.split.edited) input.value = edit.split.edited;
    input.setSelectionRange(edit.selectionStart, edit.selectionEnd);
    followScroll();
  };

  const closeFinishedBoxes = (edit: QueryEdit) => {
    applyEdit(closeFinishedExpressions(edit, props.findExpressions));
  };

  const isCaretAfterWordInput = () =>
    input.selectionStart === input.selectionEnd &&
    readTextBeforeCaret().length === caretAfterWordInput;

  const moveToSplit = (next: QuerySplit, caret: "start" | "end") => {
    const index = caret === "start" ? 0 : next.edited.length;
    applyEdit({ split: next, selectionStart: index, selectionEnd: index });
  };

  const moveToTail = () => moveToSplit(splitAtTail(props.value, props.findExpressions), "end");

  // As if the selected text were gone, since a suggestion takes its place.
  const readQueryAtCaret = (): QueryAtCaret => {
    const { split: shownSplit, selectionStart, selectionEnd } = readEdit();
    const textBefore = shownSplit.edited.slice(0, selectionStart);
    const textAfter = shownSplit.edited.slice(selectionEnd);
    // The word to come needs a space between itself and a box, also before it is there.
    const edited = textBefore + textAfter;
    return {
      split: { ...replaceEdited(shownSplit, edited || "_"), edited },
      caretInEdited: textBefore.length,
      selectedWord: shownSplit.edited.slice(selectionStart, selectionEnd),
    };
  };

  const closeSuggestions = () => {
    clearTimeout(completeTimer);
    completeController?.abort();
    completedWordStart = undefined;
    setListOpen(false);
  };

  const scrollToActiveSuggestion = () => {
    flush();
    listbox?.querySelector("[aria-selected=true]")?.scrollIntoView({ block: "nearest" });
  };

  const completeWordAtCursor = () => {
    completedWordStart = findWordStart(readTextBeforeCaret());
    clearTimeout(completeTimer);
    completeController?.abort();
    completeTimer = setTimeout(() => {
      const controller = new AbortController();
      completeController = controller;
      const { split: caretSplit, caretInEdited, selectedWord } = readQueryAtCaret();
      const query = joinSplit(caretSplit);
      const caret = caretSplit.before.length + caretInEdited;
      props.complete(query, toChars(query, caret), controller.signal).then(
        (list) => {
          if (completeController !== controller || document.activeElement !== input) return;
          const first = list[0];
          if (first) {
            const wordStart = Math.max(0, toUtf16(query, first.start) - caretSplit.before.length);
            setListLeft(readLeftInFrame(input) + measureCaretX(input, wordStart));
          }
          suggestedQuery = query;
          setSuggestions(list);
          setActiveIndex(
            selectedWord === ""
              ? findPreferredSuggestionIndex(query, list)
              : findSuggestionIndexOfWord(selectedWord, list),
          );
          setListOpen(list.length > 0);
          scrollToActiveSuggestion();
          if (list.length === 0) completedWordStart = undefined;
        },
        (error: unknown) => {
          // Completion is a help, so a failed one only hides the list.
          if (isAbortError(error)) return;
          completedWordStart = undefined;
          setListOpen(false);
        },
      );
    }, COMPLETE_DELAY_MS);
  };

  const readTextBeforeCaret = () => {
    const { split: shownSplit, selectionStart } = readEdit();
    return shownSplit.before + shownSplit.edited.slice(0, selectionStart);
  };

  const followCursor = () => {
    const text = readTextBeforeCaret();
    if (isStartingWord(text) || findWordStart(text) === completedWordStart) {
      completeWordAtCursor();
    } else {
      closeSuggestions();
    }
  };

  const applySuggestionAtCaret = (suggestion: Suggestion): QueryEdit => {
    const { split: caretSplit } = readQueryAtCaret();
    const next = applySuggestion(joinSplit(caretSplit), suggestion);
    const editedStart = Math.min(caretSplit.before.length, next.cursor);
    const editedEnd = Math.max(next.cursor, next.text.length - caretSplit.after.length);
    const caret = next.cursor - editedStart;
    return {
      split: splitAtRange(next.text, { start: editedStart, end: editedEnd }),
      selectionStart: caret,
      selectionEnd: caret,
    };
  };

  const takeSuggestion = (suggestion: Suggestion) => {
    history.record(readEdit(), false);
    applyEdit(applySuggestionAtCaret(suggestion));
    closeSuggestions();
  };

  const editToken = (segment: QuerySegment, token: QueryToken | undefined) => {
    closeHelp();
    closeSuggestions();
    const next = splitAtRange(props.value, segment);
    applyEdit({
      split: next,
      selectionStart: token?.start ?? next.edited.length,
      selectionEnd: token?.end ?? next.edited.length,
    });
    input.focus();
    if (token) completeWordAtCursor();
    else followCursor();
  };

  const removeSegment = (segment: QuerySegment) => {
    closeHelp();
    closeSuggestions();
    history.record(readEdit(), false);
    const query = props.removeExpression(props.value, segment);
    writeSplit(splitAtTail(query, props.findExpressions));
    props.onSubmit();
  };

  const clearQuery = () => {
    closeSuggestions();
    history.record(readEdit(), false);
    writeSplit({ before: "", edited: "", after: "" });
    props.onSubmit();
    input.focus();
  };

  const submitQuery = () => {
    closeSuggestions();
    moveToTail();
    props.onSubmit();
  };

  // The card stays closed until the pointer comes to another token.
  const dismissHelp = () => {
    helpController?.abort();
    setOpenHelp(undefined);
  };

  const closeHelp = () => {
    dismissHelp();
    pointedElement = undefined;
  };

  const readLeftInFrame = (element: Element) =>
    element.getBoundingClientRect().left - frame.getBoundingClientRect().left;

  const findTokenAt = (clientX: number): PointedToken | undefined => {
    const pieces = coloredPieces();
    for (const [index, element] of Array.from(pieceElements.children).entries()) {
      const box = element.getBoundingClientRect();
      const token = pieces[index]?.token;
      if (token && box.left <= clientX && clientX < box.right) {
        return { text: split().edited, token, element };
      }
    }
    return undefined;
  };

  const showHelpOf = (pointed: PointedToken | undefined) => {
    if (pointed?.element === pointedElement) return;
    closeHelp();
    if (!pointed) return;
    pointedElement = pointed.element;
    const controller = new AbortController();
    helpController = controller;
    props.help(pointed.text, pointed.token, controller.signal).then(
      (drawCard) => {
        if (helpController === controller && drawCard) {
          setOpenHelp({ left: readLeftInFrame(pointed.element), drawCard });
        }
      },
      () => {
        // Help that fails shows nothing.
      },
    );
  };

  const selectWholeQuery = (anchor: number, focus: number) => {
    applyEdit({
      split: { before: "", edited: props.value, after: "" },
      selectionStart: Math.min(anchor, focus),
      selectionEnd: Math.max(anchor, focus),
    });
    if (focus < anchor) input.setSelectionRange(focus, anchor, "backward");
  };

  // The caret and the selection leave the text field at its ends for the rest of the query.
  const moveOutOfField = (e: KeyboardEvent): boolean => {
    const { split: shownSplit, selectionStart, selectionEnd } = readEdit();
    const { before, edited } = shownSplit;
    const direction = input.selectionDirection;
    if (isShortcut(e, "a")) {
      selectWholeQuery(0, props.value.length);
      return true;
    }
    const toStart = e.key === "Home" || (e.metaKey && e.key === "ArrowLeft");
    const toEnd = e.key === "End" || (e.metaKey && e.key === "ArrowRight");
    const leavesBackwards =
      selectionStart === 0 &&
      before !== "" &&
      (toStart || e.key === "ArrowLeft" || e.key === "Backspace");
    const leavesForwards =
      selectionEnd === edited.length && (toEnd || e.key === "ArrowRight" || e.key === "Delete");
    const isCollapsed = selectionStart === selectionEnd;
    if (e.shiftKey && leavesBackwards && e.key !== "Backspace") {
      if (!isCollapsed && direction === "forward") return false;
      selectWholeQuery(before.length + selectionEnd, toStart ? 0 : before.length - 1);
      return true;
    }
    if (e.shiftKey && leavesForwards && shownSplit.after !== "" && e.key !== "Delete") {
      if (!isCollapsed && direction === "backward") return false;
      const end = before.length + edited.length;
      selectWholeQuery(before.length + selectionStart, toEnd ? props.value.length : end + 1);
      return true;
    }
    if (!isCollapsed || e.shiftKey) return false;
    if (leavesBackwards) {
      const first = segmentsBefore()[0];
      const previous =
        toStart && first
          ? splitAtRange(props.value, first)
          : splitAtPreviousSegment(shownSplit, props.findExpressions);
      if (!previous) return false;
      moveToSplit(previous, toStart ? "start" : "end");
      return true;
    }
    if (leavesForwards) {
      const next = splitAtNextSegment(shownSplit, props.findExpressions);
      if (!next) return false;
      if (toEnd) moveToTail();
      else moveToSplit(next, "start");
      return true;
    }
    return false;
  };

  const travelHistory = (e: KeyboardEvent): boolean => {
    const redoes = isRedoShortcut(e);
    if (!redoes && !isShortcut(e, "z")) return false;
    const edit = redoes ? history.redo(readEdit()) : history.undo(readEdit());
    if (edit) applyEdit(edit);
    return true;
  };

  const onKeyDown = (e: KeyboardEvent) => {
    dismissHelp();
    if (e.isComposing) return;
    if (travelHistory(e) || moveOutOfField(e)) {
      closeSuggestions();
      e.preventDefault();
      return;
    }
    const list = suggestions();
    const shown = listOpen() && list.length > 0;
    const step = toListStep(e);
    if (step !== 0) {
      e.preventDefault();
      if (!shown) {
        if (step > 0) completeWordAtCursor();
        return;
      }
      setActiveIndex((index) =>
        moveListIndex(index < 0 && step < 0 ? 0 : index, step, list.length),
      );
      scrollToActiveSuggestion();
      return;
    }
    // Until the suggestions for the last keystroke land, the list holds those of an older query.
    const pick =
      shown && joinSplit(readQueryAtCaret().split) === suggestedQuery
        ? list[activeIndex()]
        : undefined;
    switch (e.key) {
      case "Tab":
        if (shown && !e.shiftKey) {
          e.preventDefault();
          if (pick) takeSuggestion(pick);
        }
        return;
      case "Enter": {
        e.preventDefault();
        const changesQuery = pick && joinSplit(applySuggestionAtCaret(pick).split) !== props.value;
        if (changesQuery && !e.shiftKey) {
          takeSuggestion(pick);
        } else {
          submitQuery();
        }
        return;
      }
      case "Escape":
        if (shown) {
          e.preventDefault();
          closeSuggestions();
        } else {
          input.blur();
        }
        return;
    }
  };

  onCleanup(() => {
    clearTimeout(completeTimer);
    completeController?.abort();
    helpController?.abort();
  });

  return (
    <div
      ref={frame}
      class={cx(
        control,
        plain,
        FRAME_SIZES[props.size ?? "md"],
        "relative flex min-w-0 flex-1 cursor-text gap-2 focus-within:border-line-focus",
      )}
      onMouseDown={(e) => {
        if (e.target !== input) e.preventDefault();
      }}
      onClick={(e) => {
        if (e.target instanceof Element && e.target.closest("button, input, [role=listbox]"))
          return;
        input.focus();
        moveToTail();
        followCursor();
      }}
      onPointerDown={dismissHelp}
    >
      <span class={cx(ROW_HEIGHT, "flex shrink-0 items-center text-muted max-md:hidden")}>
        <SearchIcon size={14} />
      </span>
      <div class="flex min-w-0 flex-1 flex-wrap items-center gap-1 font-mono text-[13px]">
        <QueryInputSegments
          segments={segmentsBefore()}
          highlight={props.highlight}
          onEdit={editToken}
          onRemove={removeSegment}
          onPointToken={(text, token, element) => showHelpOf({ text, token, element })}
          onPointerLeave={closeHelp}
        />
        <div
          class={cx(
            "relative mx-2.25 max-w-full min-w-1",
            split().after === "" ? "grow" : "shrink-0",
            // Without the focus an empty field takes no row of its own under full ones.
            props.value !== "" &&
              split().edited === "" &&
              "not-focus-within:mr-0 not-focus-within:-ml-1 not-focus-within:min-w-0 not-focus-within:basis-0",
          )}
        >
          <input
            ref={(el) => {
              input = el;
              props.ref?.(el);
            }}
            type="text"
            // The input draws the caret and the selection, and QueryInputColors
            // draws its text. A `::selection` that sets a color loses the
            // default background, so both are set.
            class={cx(
              FIELD_TEXT,
              "absolute inset-0 block w-full bg-transparent p-0 text-transparent caret-ink outline-none selection:bg-active selection:text-transparent",
            )}
            spellcheck={false}
            autocomplete="off"
            aria-label={props.label}
            value={split().edited}
            onBeforeInput={(e) => {
              if (e.isComposing) return;
              history.record(readEdit(), isWordInput(e) && isCaretAfterWordInput());
            }}
            onCompositionStart={() => history.record(readEdit(), false)}
            onCompositionEnd={() => closeFinishedBoxes(readEdit())}
            onInput={(e) => {
              closeHelp();
              const startsWordAfterBox =
                split().edited === "" && !/\s$/.test(e.currentTarget.value);
              const edited = replaceEdited(split(), e.currentTarget.value);
              if (e.isComposing) {
                writeSplit(edited);
              } else {
                const caret = e.currentTarget.selectionStart ?? edited.edited.length;
                closeFinishedBoxes({ split: edited, selectionStart: caret, selectionEnd: caret });
                if (isWordInput(e)) caretAfterWordInput = readTextBeforeCaret().length;
              }
              if (startsWordAfterBox) completeWordAtCursor();
              else followCursor();
            }}
            onPointerMove={(e) => showHelpOf(findTokenAt(e.clientX))}
            onPointerLeave={closeHelp}
            onScroll={() => {
              closeHelp();
              followScroll();
            }}
            onSelect={followScroll}
            onKeyDown={onKeyDown}
            onKeyUp={(e) => {
              if (
                e.key === "ArrowLeft" ||
                e.key === "ArrowRight" ||
                e.key === "Home" ||
                e.key === "End"
              ) {
                followCursor();
              }
            }}
            onClick={followCursor}
            onFocus={followCursor}
            onBlur={() => {
              closeSuggestions();
              writeSplit(splitAtTail(props.value, props.findExpressions));
            }}
            role="combobox"
            aria-expanded={listShown() ? "true" : "false"}
            aria-controls={SUGGESTION_LIST_ID}
            aria-activedescendant={
              listShown() && activeIndex() >= 0 ? toSuggestionId(activeIndex()) : undefined
            }
            aria-autocomplete="list"
          />
          <QueryInputColors
            ref={(el) => (pieceElements = el)}
            class={cx(ROW_HEIGHT, FIELD_TEXT)}
            pieces={coloredPieces()}
            outlined={isEditingOneExpression()}
            scrollLeft={scrollLeft()}
          />
        </div>
        <QueryInputSegments
          segments={segmentsAfter()}
          highlight={props.highlight}
          onEdit={editToken}
          onRemove={removeSegment}
          onPointToken={(text, token, element) => showHelpOf({ text, token, element })}
          onPointerLeave={closeHelp}
        />
      </div>
      <Show when={props.value !== ""}>
        <button
          type="button"
          tabindex={-1}
          aria-label="Clear the query"
          title="Clear the query"
          class={cx(
            ROW_HEIGHT,
            "-mr-1.5 flex shrink-0 cursor-pointer items-center rounded-[5px] px-1.5 text-muted hover:bg-hover hover:text-ink pointer-coarse:px-2.5",
          )}
          onClick={clearQuery}
        >
          <CloseIcon size={13} />
        </button>
      </Show>
      <Show when={openHelp()}>
        {(help) => <QueryInputHelp left={help().left}>{help().drawCard()}</QueryInputHelp>}
      </Show>
      <Show when={listShown()}>
        <QueryInputSuggestions
          ref={(el) => (listbox = el)}
          suggestions={suggestions()}
          activeIndex={activeIndex()}
          left={listLeft()}
          onTake={takeSuggestion}
          onPoint={setActiveIndex}
        />
      </Show>
    </div>
  );
}

function isWordInput(e: InputEvent): boolean {
  return e.inputType === "insertText" && e.data !== " ";
}

function isStartingWord(textBeforeCaret: string): boolean {
  return textBeforeCaret === "" || /[\s(,]$/.test(textBeforeCaret);
}

function findWordStart(textBeforeCaret: string): number {
  return textBeforeCaret.search(/[^\s(,]*$/);
}

function isAbortError(error: unknown): boolean {
  return error instanceof DOMException && error.name === "AbortError";
}
