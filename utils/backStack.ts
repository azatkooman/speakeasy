/**
 * What the Android Back button does.
 *
 * Without a handler, Capacitor lets Back close the whole app. For an AAC app
 * that is a child losing their voice until an adult opens it again. So Back
 * walks a stack instead: the newest open window gets it first (see Dialog),
 * and only when no window is open does the board decide (see boardBackAction).
 */

type Handler = () => void;

const stack: Handler[] = [];
let base: Handler | null = null;

/** Register a window's Back handler. Returns the function that removes it. */
export const pushBackHandler = (h: Handler): (() => void) => {
  stack.push(h);
  return () => {
    const i = stack.lastIndexOf(h);
    if (i >= 0) stack.splice(i, 1);
  };
};

/**
 * The board's handler, used when no window is open. Kept apart from the stack
 * because React runs a child's effects before its parent's: a window that is
 * open on first render would otherwise register underneath the board.
 */
export const setBaseBackHandler = (h: Handler | null): void => { base = h; };

/** Run the handler Back should reach. False when nothing handled it. */
export const handleBack = (): boolean => {
  const h = stack[stack.length - 1] ?? base;
  if (!h) return false;
  h();
  return true;
};

/** For tests. */
export const resetBackHandlers = (): void => { stack.length = 0; base = null; };

export type BoardBackAction = 'closeSearch' | 'folderUp' | 'boardBack' | 'minimize' | 'none';

/**
 * Back on the board, when no window is open. On the child's home board it
 * does nothing; only a parent can leave the app with Back.
 */
export const boardBackAction = (s: {
  isSearchActive: boolean; inFolder: boolean; hasBoardHistory: boolean; isEditMode: boolean;
}): BoardBackAction => {
  if (s.isSearchActive) return 'closeSearch';
  if (s.inFolder) return 'folderUp';
  if (s.hasBoardHistory) return 'boardBack';
  return s.isEditMode ? 'minimize' : 'none';
};
