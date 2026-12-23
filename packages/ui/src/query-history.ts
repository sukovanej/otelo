import type { QueryEdit } from "./query-split";

export interface QueryHistory {
  readonly record: (edit: QueryEdit, continuesWord: boolean) => void;
  readonly undo: (current: QueryEdit) => QueryEdit | undefined;
  readonly redo: (current: QueryEdit) => QueryEdit | undefined;
}

// The browser forgets its own history when a script sets the text of a field.
export function createQueryHistory(): QueryHistory {
  const undoableEdits: QueryEdit[] = [];
  let redoableEdits: QueryEdit[] = [];

  return {
    record: (edit, continuesWord) => {
      if (!continuesWord) undoableEdits.push(edit);
      redoableEdits = [];
    },
    undo: (current) => {
      const edit = undoableEdits.pop();
      if (edit) redoableEdits.push(current);
      return edit;
    },
    redo: (current) => {
      const edit = redoableEdits.pop();
      if (edit) undoableEdits.push(current);
      return edit;
    },
  };
}
