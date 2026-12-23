interface KeyPress {
  readonly key: string;
  readonly ctrlKey: boolean;
  readonly altKey: boolean;
  readonly metaKey: boolean;
  readonly shiftKey: boolean;
}

type ListStep = -1 | 0 | 1;

export function toListStep(keyPress: KeyPress): ListStep {
  if (keyPress.key === "ArrowDown" || isCtrlLetter(keyPress, "j")) return 1;
  if (keyPress.key === "ArrowUp" || isCtrlLetter(keyPress, "k")) return -1;
  return 0;
}

export function moveListIndex(index: number, step: number, count: number): number {
  return count <= 0 ? 0 : (((index + step) % count) + count) % count;
}

export function isShortcut(keyPress: KeyPress, letter: string): boolean {
  const holdsModifier = isApplePlatform()
    ? keyPress.metaKey && !keyPress.ctrlKey
    : keyPress.ctrlKey && !keyPress.metaKey;
  return holdsModifier && !keyPress.altKey && keyPress.key.toLowerCase() === letter;
}

// Cmd+Y opens the history of the browser on a Mac.
export function isRedoShortcut(keyPress: KeyPress): boolean {
  return (
    (keyPress.shiftKey && isShortcut(keyPress, "z")) ||
    (!isApplePlatform() && isShortcut(keyPress, "y"))
  );
}

function isCtrlLetter(keyPress: KeyPress, letter: string): boolean {
  return (
    keyPress.ctrlKey &&
    !keyPress.altKey &&
    !keyPress.metaKey &&
    !keyPress.shiftKey &&
    keyPress.key.toLowerCase() === letter
  );
}

function isApplePlatform(): boolean {
  return /Mac|iPhone|iPad/.test(navigator.platform);
}
