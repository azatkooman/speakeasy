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
    coreItems: [card('yes', { isCore: true }), card('no', { isCore: true })],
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
    moveItemToFolder: vi.fn(() => Promise.resolve()),
    movePanelItem: vi.fn(() => Promise.resolve()),
    restorePlaces: vi.fn(() => Promise.resolve()),
  };
  return new Proxy(known, { get: (o, k: string) => (k in o ? o[k] : (o[k] = vi.fn())) });
};

vi.mock('../contexts/SpeakEasyContext.tsx', () => ({ useSpeakEasy: () => ctx }));

const cell = (zone: string, slot: number) =>
  document.querySelector<HTMLElement>(`[data-drop-zone="${zone}"][data-drop-slot="${slot}"]`)!;
// (0, 0) is inside every element here: happy-dom has no layout, so each
// rect is empty at the origin. That lets a lift count as "on the card".
const ptr = { clientX: 0, clientY: 0, pointerId: 1, isPrimary: true, button: 0 };
const hold = () => act(() => { vi.advanceTimersByTime(400); });

/** Hold a card (slot 0 of the grid by default), drag it to the given cell, let go. */
const dragTo = (target: HTMLElement, from: HTMLElement = cell('grid', 0)) => {
  document.elementFromPoint = () => target;
  fireEvent.pointerDown(from, ptr);
  hold();
  fireEvent.pointerMove(window, ptr);
  fireEvent.pointerUp(window, ptr);
  act(() => { vi.advanceTimersByTime(500); });
};

/**
 * Press the cell's own button, hold until it lifts, and let go on the same
 * cell, then deliver the click the browser sends after the lift. This is the
 * path a real finger takes, through the button's own handlers.
 */
const liftAndRelease = (slot: number) => {
  const target = cell('grid', slot);
  const button = target.querySelector('button')!;
  document.elementFromPoint = () => target;
  fireEvent.pointerDown(button, ptr);
  hold();
  fireEvent.pointerMove(button, ptr);
  fireEvent.pointerUp(button, ptr);
  fireEvent.click(button);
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

  it('moves a rail card by its id when dropped on another rail cell', () => {
    ctx = makeCtx(true);
    render(<BoardPage />);
    dragTo(cell('rail', 1), cell('rail', 0));
    expect(ctx.moveCoreItemToIndex).toHaveBeenCalledWith('yes', 1);
    expect(ctx.moveGridItemToSlot).not.toHaveBeenCalled();
  });

  describe('dropping on a folder', () => {
    const intoFolder = async () => {
      ctx = makeCtx(true);
      ctx.library = [card('a', { slot: 0 })];
      ctx.moveItemToFolder = vi.fn(() => Promise.resolve());
      const view = render(<BoardPage />);
      dragTo(cell('grid', 2));
      await act(async () => {});
      return view;
    };
    const status = () => document.querySelector('[data-undo-bar]');

    it('puts a card inside instead of trading places, and offers undo', async () => {
      await intoFolder();
      expect(ctx.moveItemToFolder).toHaveBeenCalledWith(expect.objectContaining({ id: 'a' }), 'card', 'f1');
      expect(ctx.moveGridItemToSlot).not.toHaveBeenCalled();
      expect(status()!.textContent).toContain('a → Food');
      fireEvent.click(status()!.querySelector('button')!);
      await act(async () => {});
      expect(ctx.restorePlaces).toHaveBeenCalledWith([{ id: 'a', zone: 'grid', category: 'root', slot: 0 }]);
      expect(status()).toBeNull();
    });

    it('the undo message goes away by itself, and with parent mode', async () => {
      const view = await intoFolder();
      act(() => { vi.advanceTimersByTime(7000); });
      expect(status()).not.toBeNull();
      act(() => { vi.advanceTimersByTime(2000); });
      expect(status()).toBeNull();
      view.unmount();
      const again = await intoFolder();
      ctx.isEditMode = false;
      again.rerender(<BoardPage />);
      expect(status()).toBeNull();
    });

    it('lights up the folder under the card, and only a folder', () => {
      ctx = makeCtx(true);
      render(<BoardPage />);
      const over = (slot: number) => { document.elementFromPoint = () => cell('grid', slot); fireEvent.pointerMove(window, ptr); };
      document.elementFromPoint = () => cell('grid', 0);
      fireEvent.pointerDown(cell('grid', 0), ptr);
      hold();
      over(2);
      expect(cell('grid', 2).hasAttribute('data-drop-into')).toBe(true);
      over(1);
      expect(cell('grid', 2).hasAttribute('data-drop-into')).toBe(false);
      expect(cell('grid', 1).hasAttribute('data-drop-into')).toBe(false);
      fireEvent.pointerUp(window, ptr);
    });

    it('a folder dropped on a card still trades places', () => {
      ctx = makeCtx(true);
      ctx.moveItemToFolder = vi.fn(() => Promise.resolve());
      render(<BoardPage />);
      dragTo(cell('grid', 0), cell('grid', 2));
      expect(ctx.moveGridItemToSlot).toHaveBeenCalledWith('f1', 0);
      expect(ctx.moveItemToFolder).not.toHaveBeenCalled();
    });
  });

  describe('between the side panel and the board', () => {
    const bar = () => document.querySelector('[data-undo-bar]');
    const drop = async (from: HTMLElement, to: () => HTMLElement) => {
      document.elementFromPoint = () => from;
      fireEvent.pointerDown(from, ptr);
      hold();
      document.elementFromPoint = () => to();
      fireEvent.pointerMove(window, ptr);
      const ringed = to().closest<HTMLElement>('[data-drop-slot]')?.outerHTML.includes('ring-primary ring-offset-2');
      fireEvent.pointerUp(window, ptr);
      act(() => { vi.advanceTimersByTime(500); });
      await act(async () => {});
      return ringed;
    };
    const undo = async () => { fireEvent.click(bar()!.querySelector('button')!); await act(async () => {}); };
    beforeEach(() => { ctx = makeCtx(true); render(<BoardPage />); });

    it('a panel card dropped on an empty cell goes there, with undo', async () => {
      expect(await drop(cell('rail', 1), () => cell('grid', 1))).toBe(true);
      expect(ctx.movePanelItem).toHaveBeenCalledWith('no', 'grid', 1);
      expect(bar()!.textContent).toContain('no → app.home_folder');
      await undo();
      expect(ctx.restorePlaces).toHaveBeenCalledWith([{ id: 'no', zone: 'rail', category: 'root', slot: 1 }]);
      expect(bar()).toBeNull();
    });

    it('a panel card dropped on a card trades places, and undo knows both', async () => {
      await drop(cell('rail', 1), () => cell('grid', 0));
      expect(ctx.movePanelItem).toHaveBeenCalledWith('no', 'grid', 0);
      expect(bar()!.textContent).toContain('no ⇄ a');
      await undo();
      expect(ctx.restorePlaces).toHaveBeenCalledWith([
        { id: 'no', zone: 'rail', category: 'root', slot: 1 },
        { id: 'a', zone: 'grid', category: 'root', slot: 0 },
      ]);
    });

    it('a panel card dropped on a folder goes inside', async () => {
      await drop(cell('rail', 0), () => cell('grid', 2));
      expect(ctx.moveItemToFolder).toHaveBeenCalledWith(expect.objectContaining({ id: 'yes' }), 'card', 'f1');
      expect(ctx.movePanelItem).not.toHaveBeenCalled();
      await undo();
      expect(ctx.restorePlaces).toHaveBeenCalledWith([{ id: 'yes', zone: 'rail', category: 'root', slot: 0 }]);
    });

    it('a board card can trade with a panel card or join below the last one', async () => {
      await drop(cell('grid', 0), () => cell('rail', 0));
      expect(ctx.movePanelItem).toHaveBeenLastCalledWith('a', 'rail', 0);
      expect(await drop(cell('grid', 0), () => cell('rail', 2))).toBe(true);
      expect(ctx.movePanelItem).toHaveBeenLastCalledWith('a', 'rail', 2);
      expect(bar()!.textContent).toContain('a → modal.create.core');
      expect(ctx.moveGridItemToSlot).not.toHaveBeenCalled();
    });

    it('a folder cannot go in the panel', async () => {
      await drop(cell('grid', 2), () => cell('rail', 0));
      expect(ctx.movePanelItem).not.toHaveBeenCalled();
      expect(ctx.moveGridItemToSlot).not.toHaveBeenCalled();
      expect(bar()).toBeNull();
    });

    it('the spot below the last panel card is a target only for a card from the board', () => {
      expect(cell('rail', 2)).toBeNull();
      document.elementFromPoint = () => cell('rail', 0);
      fireEvent.pointerDown(cell('rail', 0), ptr);
      hold();
      expect(cell('rail', 2)).toBeNull();
      fireEvent.pointerUp(window, ptr);
    });

    it('a later move takes the old undo message away', async () => {
      await drop(cell('rail', 1), () => cell('grid', 1));
      expect(bar()).not.toBeNull();
      await drop(cell('grid', 0), () => cell('grid', 1));
      expect(ctx.moveGridItemToSlot).toHaveBeenCalled();
      expect(bar()).toBeNull();
    });
  });

  it('stops the board scrolling under a dragged card in the grid and the rail', () => {
    ctx = makeCtx(true);
    render(<BoardPage />);
    const touchMove = (target: Element) => {
      const ev = new Event('touchmove', { bubbles: true, cancelable: true });
      target.dispatchEvent(ev);
      return ev.defaultPrevented;
    };
    for (const from of [cell('grid', 0), cell('rail', 0)]) {
      document.elementFromPoint = () => from;
      fireEvent.pointerDown(from, ptr);
      hold();
      expect(touchMove(from)).toBe(true);
      fireEvent.pointerUp(window, ptr);
      act(() => { vi.runAllTimers(); });
      expect(touchMove(from)).toBe(false);
    }
  });

  it('moves the card picked up, not whatever its slot holds after a reload', () => {
    ctx = makeCtx(true);
    const { rerender } = render(<BoardPage />);
    document.elementFromPoint = () => cell('grid', 1);
    fireEvent.pointerDown(cell('grid', 0), ptr);
    hold();
    // An earlier save lands mid-drag: slot 0 now shows the folder.
    ctx.gridCells = [folder, null, card('a')];
    rerender(<BoardPage />);
    fireEvent.pointerMove(window, ptr);
    fireEvent.pointerUp(window, ptr);
    act(() => { vi.runAllTimers(); });
    expect(ctx.moveGridItemToSlot).toHaveBeenCalledWith('a', 1);
  });

  it('a tap still selects a card and opens a folder', () => {
    // Guards the two tests below: they would pass trivially if the helper's
    // presses could not activate anything at all.
    ctx = makeCtx(true);
    render(<BoardPage />);
    const cardButton = cell('grid', 0).querySelector('button')!;
    fireEvent.pointerDown(cardButton, ptr);
    fireEvent.pointerUp(cardButton, ptr);
    expect(ctx.selectItem).toHaveBeenCalledTimes(1);
    fireEvent.click(cell('grid', 2).querySelector('button')!);
    expect(ctx.navigateToFolder).toHaveBeenCalledWith('f1');
  });

  it('releasing a dragged card does not say it', () => {
    ctx = makeCtx(true);
    render(<BoardPage />);
    liftAndRelease(0);
    expect(ctx.selectItem).not.toHaveBeenCalled();
  });

  it('releasing a dragged folder does not open it', () => {
    ctx = makeCtx(true);
    render(<BoardPage />);
    liftAndRelease(2);
    expect(ctx.navigateToFolder).not.toHaveBeenCalled();
  });

  it('ignores a second arrow tap while the last move is still saving', () => {
    // Both taps read the same positions, so the second would undo or scramble
    // the first. A save that never finishes keeps the first one in flight.
    ctx = makeCtx(true);
    ctx.reorderGrid = vi.fn(() => new Promise(() => {}));
    ctx.reorderCore = vi.fn(() => new Promise(() => {}));
    render(<BoardPage />);
    const tapTwice = (button: Element) => { fireEvent.click(button); fireEvent.click(button); };

    const [, cardRight] = cell('grid', 0).querySelectorAll('[aria-label="move.title"]');
    tapTwice(cardRight);
    expect(ctx.reorderGrid).toHaveBeenCalledTimes(1);
    expect(ctx.reorderGrid).toHaveBeenCalledWith('a', 1);

    tapTwice(cell('grid', 2).querySelector('[aria-label="a11y.move_left"]')!);
    tapTwice(cell('rail', 0).querySelector('[aria-label="move.down"]')!);
    expect(ctx.reorderGrid).toHaveBeenCalledTimes(1);
    expect(ctx.reorderCore).not.toHaveBeenCalled();
  });

  it('lets the next arrow move run once the last one has saved', async () => {
    ctx = makeCtx(true);
    let finish = () => {};
    ctx.reorderGrid = vi.fn(() => new Promise<void>(r => { finish = r; }));
    ctx.reorderCore = vi.fn(() => Promise.resolve());
    render(<BoardPage />);
    fireEvent.click(cell('grid', 2).querySelector('[aria-label="a11y.move_left"]')!);
    expect(ctx.reorderGrid).toHaveBeenCalledWith('f1', -1);
    fireEvent.click(cell('rail', 1).querySelector('[aria-label="move.up"]')!);
    expect(ctx.reorderCore).not.toHaveBeenCalled();
    await act(async () => { finish(); });
    fireEvent.click(cell('rail', 1).querySelector('[aria-label="move.up"]')!);
    expect(ctx.reorderCore).toHaveBeenCalledWith('no', -1);
  });

  it('does nothing on a long press in child mode', () => {
    ctx = makeCtx(false);
    render(<BoardPage />);
    dragTo(cell('grid', 1));
    expect(ctx.moveGridItemToSlot).not.toHaveBeenCalled();
    expect(cell('grid', 0).className).not.toContain('opacity-40');
  });
});

describe('bringing a new card into view', () => {
  const scrolled = vi.fn();
  beforeEach(() => {
    vi.useFakeTimers(); scrolled.mockClear();
    Element.prototype.scrollIntoView = function (this: Element) { scrolled((this as HTMLElement).dataset.dropSlot); };
  });
  afterEach(() => { cleanup(); vi.useRealTimers(); });

  const show = (cells: unknown[]) => { ctx.gridCells = cells; ctx.gridItems = cells.filter(Boolean); };
  const settle = () => act(() => { vi.advanceTimersByTime(300); });

  it('scrolls to the card itself, wherever it landed', () => {
    ctx = makeCtx(true);
    const { rerender } = render(<BoardPage />);
    settle();
    expect(scrolled).not.toHaveBeenCalled();
    show([card('a'), card('new'), folder]);
    rerender(<BoardPage />);
    settle();
    expect(scrolled.mock.calls).toEqual([['1']]);
  });

  it('stays put when a card leaves, in child mode, and when many arrive at once', () => {
    ctx = makeCtx(true);
    const view = render(<BoardPage />);
    show([null, null, folder]);
    view.rerender(<BoardPage />);
    settle();
    show([card('x'), card('y'), folder]);
    view.rerender(<BoardPage />);
    settle();
    ctx.isEditMode = false;
    view.rerender(<BoardPage />);
    show([card('x'), card('y'), folder, card('z')]);
    view.rerender(<BoardPage />);
    settle();
    expect(scrolled).not.toHaveBeenCalled();
  });
});

describe('side column labels', () => {
  afterEach(() => { cleanup(); });

  it('rail labels wrap instead of truncating', () => {
    ctx = makeCtx(false);
    render(<BoardPage />);
    const railLabel = cell('rail', 0).querySelector<HTMLElement>('[data-part="card-label"]')!;
    expect(railLabel.className).not.toMatch(/(^|\s)truncate(\s|$)/);
    expect(railLabel.className).toMatch(/(^|\s)sm:truncate(\s|$)/);
    expect(railLabel.className).toMatch(/\bline-clamp-2\b/);
    expect(railLabel.className).toMatch(/\bbreak-words\b/);
    expect(railLabel.className).toMatch(/\bhyphens-auto\b/);
    expect(railLabel.className).toMatch(/(^|\s)px-\[3px\](\s|$)/);
  });

  it('the side column has less side padding on phones', () => {
    ctx = makeCtx(false);
    render(<BoardPage />);
    const rail = cell('rail', 0).closest('nav')!;
    expect(rail.className).toMatch(/(^|\s)px-1(\s|$)/);
    expect(rail.className).toMatch(/(^|\s)sm:px-2(\s|$)/);
  });

  it('rings around side column cards fit inside the column on phones', () => {
    ctx = makeCtx(false);
    render(<BoardPage />);
    const wrapper = cell('rail', 0);
    const button = wrapper.querySelector('button')!;
    expect(wrapper.className).toMatch(/(^|\s)max-sm:ring-offset-0(\s|$)/);
    expect(button.className).toMatch(/(^|\s)max-sm:ring-offset-0(\s|$)/);
    expect(button.className).toMatch(/(^|\s)max-sm:focus-visible:ring-offset-0(\s|$)/);
  });

  it('grid card labels are unchanged', () => {
    ctx = makeCtx(false);
    render(<BoardPage />);
    const gridLabel = cell('grid', 0).querySelector<HTMLElement>('[data-part="card-label"]')!;
    expect(gridLabel.className).not.toMatch(/\bline-clamp-2\b/);
  });
});
