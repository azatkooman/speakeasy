// @vitest-environment happy-dom
import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import React from 'react';
import { render, fireEvent, act, cleanup } from '@testing-library/react';
import { BoardPage } from '../pages/BoardPage';

vi.mock('@capacitor/haptics', () => ({
  Haptics: { impact: vi.fn(() => Promise.resolve()) },
  ImpactStyle: { Light: 'LIGHT' },
}));

/**
 * Just enough of the context for BoardPage to render a small board. Anything
 * not listed is a no-op function, which covers the closed modals.
 */
const card = (id: string, extra: object = {}) => ({
  id, profileId: 'p1', boardId: 'b1', label: id, imageUrl: '/pictograms/1.png',
  category: 'root', createdAt: 1, ...extra,
});
const folder = { id: 'f1', type: 'folder', profileId: 'p1', boardId: 'b1', label: 'Food', colorTheme: 'orange', parentId: 'root', icon: 'Apple' };

let ctx: Record<string, unknown>;
const makeCtx = (isEditMode: boolean) => {
  const known: Record<string, unknown> = {
    gridItems: [card('a'), folder],
    gridCells: [card('a'), null, folder],
    grid: { cols: 3, rows: 1 },
    coreItems: [card('yes', { isCore: true })],
    sentence: [], categories: [], breadcrumbs: [], profiles: [{ id: 'p1' }], boards: [],
    vocabulary: [], searchResults: [], library: {},
    settings: { language: 'en', selectionMode: 'release' },
    isEditMode, isSearchActive: false, currentFolderId: 'root', currentProfileId: 'p1',
    currentBoardId: 'b1', previewItemId: null, searchQuery: '', isPlaying: false, activeIndex: -1,
    t: (k: string) => k,
    selectItem: vi.fn(),
    navigateToFolder: vi.fn(),
    moveGridItemToSlot: vi.fn(() => Promise.resolve()),
    moveCoreItemToIndex: vi.fn(() => Promise.resolve()),
  };
  return new Proxy(known, { get: (o, k: string) => (k in o ? o[k] : (o[k] = vi.fn())) });
};

vi.mock('../contexts/SpeakEasyContext.tsx', () => ({ useSpeakEasy: () => ctx }));

const cell = (zone: string, slot: number) =>
  document.querySelector<HTMLElement>(`[data-drop-zone="${zone}"][data-drop-slot="${slot}"]`)!;
const ptr = (x: number) => ({ clientX: x, clientY: 10, pointerId: 1, isPrimary: true, button: 0 });

/** Hold slot 0's card, drag it to the given cell, let go. */
const dragTo = (target: HTMLElement) => {
  document.elementFromPoint = () => target;
  fireEvent.pointerDown(cell('grid', 0), ptr(0));
  act(() => { vi.advanceTimersByTime(400); });
  fireEvent.pointerMove(window, ptr(0));
  fireEvent.pointerUp(window, ptr(0));
  act(() => { vi.runAllTimers(); });
};

describe('BoardPage drag to reorder', () => {
  beforeEach(() => { vi.useFakeTimers(); });
  afterEach(() => { cleanup(); vi.useRealTimers(); });

  it('marks every grid and rail cell as a drop slot', () => {
    ctx = makeCtx(true);
    render(<BoardPage />);
    expect(cell('grid', 0)).toBeTruthy();
    expect(cell('grid', 1)).toBeTruthy(); // the empty cell
    expect(cell('grid', 2)).toBeTruthy(); // the folder
    expect(cell('rail', 0)).toBeTruthy();
  });

  it('moves a card to the cell it is dropped on in parent mode', () => {
    ctx = makeCtx(true);
    render(<BoardPage />);
    dragTo(cell('grid', 1));
    expect(ctx.moveGridItemToSlot).toHaveBeenCalledWith('a', 1);
  });

  it('does nothing on a long press in child mode', () => {
    ctx = makeCtx(false);
    render(<BoardPage />);
    dragTo(cell('grid', 1));
    expect(ctx.moveGridItemToSlot).not.toHaveBeenCalled();
    expect(cell('grid', 0).className).not.toContain('opacity-40');
  });
});
