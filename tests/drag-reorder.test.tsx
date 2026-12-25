// @vitest-environment happy-dom
import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import React, { useRef } from 'react';
import { render, fireEvent, act, cleanup } from '@testing-library/react';
import { useDragReorder, DragState, DropZone } from '../utils/useDragReorder';

// Haptics has no web implementation worth exercising here.
vi.mock('@capacitor/haptics', () => ({
  Haptics: { impact: vi.fn(() => Promise.resolve()) },
  ImpactStyle: { Light: 'LIGHT' },
}));

/**
 * Three grid cells laid out 100 px apart on x, plus one rail cell at x 500.
 * The DOM has no layout, so document.elementFromPoint is stubbed to answer
 * from the same table.
 */
const cellAt = (x: number): Element | null => {
  if (x >= 500) return document.querySelector('[data-testid="rail-0"]');
  const i = Math.floor(x / 100);
  return document.querySelector(`[data-testid="grid-${i}"]`);
};

let latest: { drag: DragState | null; isDragActive: () => boolean } | null = null;

const scrollBoxes: Record<string, React.RefObject<HTMLElement | null>> = {};

const Board = ({ enabled, onDrop, onCellClick, dropsInto, canCross, ids = ['a', 'b', 'c'] }: {
  dropsInto?: (zone: DropZone, itemId: string | undefined, to: number) => boolean;
  canCross?: (itemId: string | undefined) => boolean;
  enabled: boolean;
  onDrop: (zone: DropZone, from: number, to: number, itemId: string | undefined, toZone: DropZone) => void;
  onCellClick?: () => void;
  /** The item shown in each grid slot. */
  ids?: string[];
}) => {
  const grid = useRef<HTMLElement | null>(null);
  const rail = useRef<HTMLElement | null>(null);
  const root = useRef<HTMLDivElement | null>(null);
  const cover = useRef<HTMLElement | null>(null);
  Object.assign(scrollBoxes, { grid, rail, cover });
  const { cellProps, drag, isDragActive } = useDragReorder({
    enabled, onDrop, dropsInto, canCross, scrollContainers: { grid, rail }, cover, touchRoot: root,
  });
  latest = { drag, isDragActive };
  return (
    <div ref={root} data-testid="root">
      {[0, 1, 2].map(slot => (
        <div key={slot} data-testid={`grid-${slot}`} {...cellProps('grid', slot, true, ids[slot])}>
          <button type="button" data-testid={`btn-${slot}`} onClick={onCellClick}>card {slot}</button>
          {slot === 0 && <button type="button" data-cell-edit data-testid="gear">gear</button>}
        </div>
      ))}
      <div data-testid="rail-0" {...cellProps('rail', 0, true)}>rail</div>
    </div>
  );
};

const ptr = (x: number) => ({ clientX: x, clientY: 10, pointerId: 1, isPrimary: true, button: 0 });
const down = (el: Element, x: number) => fireEvent.pointerDown(el, ptr(x));
const move = (x: number) => fireEvent.pointerMove(window, ptr(x));
const up = (x: number) => fireEvent.pointerUp(window, ptr(x));
const wait = (ms: number) => act(() => { vi.advanceTimersByTime(ms); });

describe('useDragReorder', () => {
  beforeEach(() => {
    vi.useFakeTimers();
    document.elementFromPoint = (x: number) => cellAt(x);
    latest = null;
  });
  afterEach(() => {
    cleanup();
    // A drop leaves a short-lived click swallower on window; let it expire so
    // it cannot eat the next test's click.
    vi.runOnlyPendingTimers();
    vi.useRealTimers();
  });

  it('picks up after holding 400 ms', () => {
    const { getByTestId } = render(<Board enabled onDrop={() => {}} />);
    down(getByTestId('btn-0'), 50);
    wait(399);
    expect(latest!.drag).toBeNull();
    wait(1);
    expect(latest!.drag).toEqual({ zone: 'grid', fromSlot: 0, overZone: 'grid', overSlot: 0, into: false });
    expect(latest!.isDragActive()).toBe(true);
  });

  it('a swipe is not a pick-up', () => {
    const { getByTestId } = render(<Board enabled onDrop={() => {}} />);
    down(getByTestId('btn-0'), 50);
    wait(100);
    move(60);
    wait(400);
    expect(latest!.drag).toBeNull();
    expect(latest!.isDragActive()).toBe(false);
  });

  it('drops on another cell', () => {
    const onDrop = vi.fn();
    const { getByTestId } = render(<Board enabled onDrop={onDrop} />);
    down(getByTestId('btn-0'), 50);
    wait(400);
    move(250);
    expect(latest!.drag).toEqual({ zone: 'grid', fromSlot: 0, overZone: 'grid', overSlot: 2, into: false });
    up(250);
    expect(onDrop).toHaveBeenCalledTimes(1);
    expect(onDrop).toHaveBeenCalledWith('grid', 0, 2, 'a', 'grid');
    expect(latest!.drag).toBeNull();
    expect(document.querySelectorAll('[data-drag-ghost]')).toHaveLength(0);
  });

  it('reports the item picked up even if the board reloads mid-drag', () => {
    // A save finishing during the hold swaps what slot 0 holds. The drop must
    // still name the card the finger is carrying.
    const onDrop = vi.fn();
    const { getByTestId, rerender } = render(<Board enabled onDrop={onDrop} />);
    down(getByTestId('btn-0'), 50);
    wait(400);
    rerender(<Board enabled onDrop={onDrop} ids={['b', 'a', 'c']} />);
    move(250);
    up(250);
    expect(onDrop).toHaveBeenCalledWith('grid', 0, 2, 'a', 'grid');
  });

  it('dropping on its own cell does nothing and swallows the click', () => {
    const onDrop = vi.fn();
    const onCellClick = vi.fn();
    const { getByTestId } = render(<Board enabled onDrop={onDrop} onCellClick={onCellClick} />);
    down(getByTestId('btn-0'), 50);
    wait(400);
    up(50);
    fireEvent.click(getByTestId('btn-0'));
    expect(onDrop).not.toHaveBeenCalled();
    expect(onCellClick).not.toHaveBeenCalled();
    expect(latest!.drag).toBeNull();
    // A new press ends the swallowing: its click is a real press again.
    down(getByTestId('btn-0'), 50);
    up(50);
    fireEvent.click(getByTestId('btn-0'));
    expect(onCellClick).toHaveBeenCalledTimes(1);
  });

  it('keeps swallowing a late click after the lift until the next press', () => {
    // Android sends the click after a touch from a separate task, so it can
    // land well after pointerup. A folder put back where it was must not open.
    const onCellClick = vi.fn();
    const { getByTestId } = render(<Board enabled onDrop={() => {}} onCellClick={onCellClick} />);
    down(getByTestId('btn-2'), 250);
    wait(400);
    up(250);
    wait(300);
    expect(latest!.isDragActive()).toBe(true);
    fireEvent.click(getByTestId('btn-2'));
    expect(onCellClick).not.toHaveBeenCalled();
    // The next press is a fresh one: its click goes through.
    down(getByTestId('btn-2'), 250);
    expect(latest!.isDragActive()).toBe(false);
    up(250);
    fireEvent.click(getByTestId('btn-2'));
    expect(onCellClick).toHaveBeenCalledTimes(1);
  });

  it('stops swallowing clicks 400 ms after the lift', () => {
    const onCellClick = vi.fn();
    const { getByTestId } = render(<Board enabled onDrop={() => {}} onCellClick={onCellClick} />);
    down(getByTestId('btn-2'), 250);
    wait(400);
    up(250);
    wait(400);
    expect(latest!.isDragActive()).toBe(false);
    fireEvent.click(getByTestId('btn-2'));
    expect(onCellClick).toHaveBeenCalledTimes(1);
  });

  it('ignores presses on the gear and arrows', () => {
    const { getByTestId } = render(<Board enabled onDrop={() => {}} />);
    down(getByTestId('gear'), 50);
    wait(400);
    expect(latest!.drag).toBeNull();
  });

  it('does nothing when disabled', () => {
    const { getByTestId } = render(<Board enabled={false} onDrop={() => {}} />);
    down(getByTestId('btn-0'), 50);
    wait(400);
    expect(latest!.drag).toBeNull();
  });

  it('lets the board scroll until pick-up, then stops it', () => {
    const touchMove = (target: Element) => {
      const ev = new Event('touchmove', { bubbles: true, cancelable: true });
      target.dispatchEvent(ev);
      return ev.defaultPrevented;
    };
    // Chrome fixes at touchstart whether a touch's moves can be cancelled, so
    // a non-passive listener must exist before any press, not from pick-up.
    // It sits on the board only: on document it would make every touch
    // scroll on the page, modals included, wait for the main thread.
    // Spy where happy-dom's nodes actually get addEventListener from, which
    // is not always the global EventTarget.
    let owner: object = document;
    while (!Object.prototype.hasOwnProperty.call(owner, 'addEventListener')) owner = Object.getPrototypeOf(owner);
    const add = vi.spyOn(owner as EventTarget, 'addEventListener');
    const { getByTestId } = render(<Board enabled onDrop={() => {}} />);
    // React's own touchmove listeners are passive, so only ours is left.
    const blockers = add.mock.calls
      .map((call, i) => ({ call, on: add.mock.contexts[i] }))
      .filter(({ call: [type, , opts] }) =>
        type === 'touchmove' && typeof opts === 'object' && opts.passive === false);
    add.mockRestore();
    expect(blockers).toHaveLength(1);
    expect(blockers[0].on).toBe(getByTestId('root'));

    const card = getByTestId('btn-0');
    down(card, 50);
    expect(touchMove(card)).toBe(false);
    wait(400);
    expect(touchMove(card)).toBe(true);
    up(50);
    expect(touchMove(card)).toBe(false);
  });

  it('a throwing onDrop does not leave the drag stuck active', () => {
    const onDrop = vi.fn(() => { throw new Error('save failed'); });
    const { getByTestId } = render(<Board enabled onDrop={onDrop} />);
    down(getByTestId('btn-0'), 50);
    wait(400);
    move(250);
    expect(() => up(250)).toThrow('save failed');
    expect(onDrop).toHaveBeenCalledTimes(1);
    wait(400);
    expect(latest!.isDragActive()).toBe(false);
  });

  it('a cancelled pointer mid-drag drops nothing and cleans up', () => {
    const onDrop = vi.fn();
    const { getByTestId } = render(<Board enabled onDrop={onDrop} />);
    down(getByTestId('btn-0'), 50);
    wait(400);
    move(250);
    fireEvent.pointerCancel(window, ptr(250));
    expect(onDrop).not.toHaveBeenCalled();
    expect(latest!.drag).toBeNull();
    expect(latest!.isDragActive()).toBe(false);
    expect(document.querySelectorAll('[data-drag-ghost]')).toHaveLength(0);
  });

  it.each([
    ['the window loses focus', () => fireEvent.blur(window)],
    ['the page is hidden', () => fireEvent(document, new Event('visibilitychange'))],
  ])('drops nothing when %s mid-drag', (_, interrupt) => {
    // A mouse lift can be lost when focus leaves the window. Without this the
    // card would stay in hand and land wherever the next click lets go.
    const onDrop = vi.fn();
    const { getByTestId } = render(<Board enabled onDrop={onDrop} />);
    down(getByTestId('btn-0'), 50);
    wait(400);
    move(250);
    act(() => { interrupt(); });
    expect(latest!.drag).toBeNull();
    expect(latest!.isDragActive()).toBe(false);
    expect(document.querySelectorAll('[data-drag-ghost]')).toHaveLength(0);
    up(250);
    expect(onDrop).not.toHaveBeenCalled();
  });

  it('shrinks the card in hand over a cell it would go into, and grows it back', () => {
    const { getByTestId } = render(<Board enabled onDrop={() => {}} dropsInto={(_z, id, to) => id === 'a' && to === 1} />);
    const ghostScale = () => Number(/scale\(([\d.]+)\)/.exec(document.querySelector<HTMLElement>('[data-drag-ghost]')!.style.transform)![1]);
    down(getByTestId('btn-0'), 50);
    wait(400);
    expect(ghostScale()).toBeGreaterThan(1);
    act(() => { move(150); });
    expect(latest!.drag!.into).toBe(true);
    expect(ghostScale()).toBeLessThan(0.6);
    act(() => { move(250); });
    expect(latest!.drag!.into).toBe(false);
    expect(ghostScale()).toBeGreaterThan(1);
    act(() => { up(250); });
  });

  it('stays in its own zone unless the item may cross', () => {
    const onDrop = vi.fn();
    const { getByTestId } = render(<Board enabled onDrop={onDrop} />);
    down(getByTestId('btn-1'), 150);
    wait(400);
    move(550);
    expect(latest!.drag).toEqual({ zone: 'grid', fromSlot: 1, overZone: null, overSlot: null, into: false });
    up(550);
    expect(onDrop).not.toHaveBeenCalled();
    expect(latest!.drag).toBeNull();
  });

  it('drops on the other zone when the item may cross', () => {
    const onDrop = vi.fn();
    const { getByTestId } = render(<Board enabled onDrop={onDrop} canCross={id => id === 'a'} />);
    down(getByTestId('btn-0'), 50);
    wait(400);
    move(550);
    // Same slot number as it came from, but another place.
    expect(latest!.drag).toEqual({ zone: 'grid', fromSlot: 0, overZone: 'rail', overSlot: 0, into: false });
    up(550);
    expect(onDrop).toHaveBeenCalledWith('grid', 0, 0, 'a', 'rail');
  });

  it('shrinks the card in hand over a narrower panel card, so the target shows around it', () => {
    const { getByTestId } = render(<Board enabled onDrop={() => {}} canCross={() => true} />);
    const wide = (id: string, width: number) => {
      getByTestId(id).getBoundingClientRect = () => ({ left: 0, right: width, top: 0, bottom: 80, width, height: 80, x: 0, y: 0, toJSON: () => '' });
    };
    wide('grid-0', 100);
    wide('rail-0', 50);
    down(getByTestId('btn-0'), 50);
    wait(400);
    const scale = () => Number(/scale\(([\d.]+)\)/.exec(document.querySelector<HTMLElement>('[data-drag-ghost]')!.style.transform)![1]);
    move(550);
    expect(scale()).toBeCloseTo(0.4);
    move(250);
    expect(scale()).toBeCloseTo(1.05);
    up(50);
  });

  it('scrolls just above a menu that covers the bottom of the list', () => {
    const { getByTestId } = render(<Board enabled onDrop={() => {}} />);
    const at = (top: number, bottom: number) => {
      const el = document.createElement('div');
      el.getBoundingClientRect = () => ({ left: 0, right: 100, top, bottom, width: 100, height: bottom - top, x: 0, y: top, toJSON: () => '' });
      return el;
    };
    const grid = at(0, 400);
    scrollBoxes.grid.current = grid;
    scrollBoxes.cover.current = at(300, 400);
    down(getByTestId('btn-0'), 50);
    wait(400);
    fireEvent.pointerMove(window, { ...ptr(50), clientY: 200 });
    wait(100);
    expect(grid.scrollTop).toBe(0);
    fireEvent.pointerMove(window, { ...ptr(50), clientY: 290 });
    wait(100);
    expect(grid.scrollTop).toBeGreaterThan(0);
    up(50);
  });

  it('scrolls the zone under the finger, not the one the card came from', () => {
    const { getByTestId } = render(<Board enabled onDrop={() => {}} canCross={() => true} />);
    const box = (el: HTMLElement, left: number) => {
      el.getBoundingClientRect = () => ({ left, right: left + 100, top: 0, bottom: 400, width: 100, height: 400, x: left, y: 0, toJSON: () => '' });
      return el;
    };
    const grid = box(document.createElement('div'), 0);
    const rail = box(document.createElement('div'), 500);
    scrollBoxes.grid.current = grid;
    scrollBoxes.rail.current = rail;
    down(getByTestId('btn-0'), 50);
    wait(400);
    fireEvent.pointerMove(window, { ...ptr(550), clientY: 395 });
    wait(100);
    expect(rail.scrollTop).toBeGreaterThan(0);
    expect(grid.scrollTop).toBe(0);
    up(50);
  });
});
