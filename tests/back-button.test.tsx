// @vitest-environment happy-dom
import { describe, it, expect, afterEach, beforeEach, vi } from 'vitest';
import React from 'react';
import { render, cleanup } from '@testing-library/react';

/**
 * The Android Back button. It used to close the whole app, so a child who
 * pressed it lost their voice until an adult opened SpeakEasy again. Now it
 * closes the top window first, then steps back out of a folder or board, and
 * on the child's home board it does nothing at all.
 */

vi.mock('../contexts/SpeakEasyContext.tsx', () => ({
  useSpeakEasy: () => ({ settings: {} }),
}));

import { pushBackHandler, setBaseBackHandler, handleBack, boardBackAction, resetBackHandlers } from '../utils/backStack';
import Dialog from '../components/Dialog';

describe('the back handler stack', () => {
  beforeEach(() => resetBackHandlers());

  it('runs the newest handler first, and forgets one that is removed', () => {
    const calls: string[] = [];
    const removeA = pushBackHandler(() => calls.push('a'));
    const removeB = pushBackHandler(() => calls.push('b'));
    handleBack();
    removeB();
    handleBack();
    removeA();
    expect(calls).toEqual(['b', 'a']);
  });

  it('falls back to the board when no window is open', () => {
    const base = vi.fn();
    setBaseBackHandler(base);
    expect(handleBack()).toBe(true);
    expect(base).toHaveBeenCalled();
    setBaseBackHandler(null);
    expect(handleBack()).toBe(false);
  });
});

describe('what Back does on the board', () => {
  const at = (p: Partial<Parameters<typeof boardBackAction>[0]>) =>
    boardBackAction({ isSearchActive: false, inFolder: false, hasBoardHistory: false, isEditMode: false, ...p });

  it('closes search, then leaves a folder, then goes back a board', () => {
    expect(at({ isSearchActive: true, inFolder: true })).toBe('closeSearch');
    expect(at({ inFolder: true, hasBoardHistory: true })).toBe('folderUp');
    expect(at({ hasBoardHistory: true })).toBe('boardBack');
  });

  it('does nothing on the home board in child mode, and leaves the app only in parent mode', () => {
    expect(at({})).toBe('none');
    expect(at({ isEditMode: true })).toBe('minimize');
  });
});

describe('windows and the Back button', () => {
  beforeEach(() => resetBackHandlers());
  afterEach(cleanup);

  it('Back closes an open window', () => {
    const onClose = vi.fn();
    render(<Dialog isOpen onClose={onClose} label="x"><p>hi</p></Dialog>);
    expect(handleBack()).toBe(true);
    expect(onClose).toHaveBeenCalled();
  });

  it('Back does not close a window that must be closed on purpose, and does not reach the board', () => {
    const onClose = vi.fn();
    const base = vi.fn();
    setBaseBackHandler(base);
    render(<Dialog isOpen dismissible={false} onClose={onClose} label="x"><p>hi</p></Dialog>);
    handleBack();
    expect(onClose).not.toHaveBeenCalled();
    expect(base).not.toHaveBeenCalled();
  });

  it('a closed window no longer catches Back', () => {
    const onClose = vi.fn();
    const base = vi.fn();
    setBaseBackHandler(base);
    const view = render(<Dialog isOpen onClose={onClose} label="x"><p>hi</p></Dialog>);
    view.rerender(<Dialog isOpen={false} onClose={onClose} label="x"><p>hi</p></Dialog>);
    handleBack();
    expect(onClose).not.toHaveBeenCalled();
    expect(base).toHaveBeenCalled();
  });
});
