// @vitest-environment happy-dom
import { describe, it, expect, afterEach, vi } from 'vitest';
import React from 'react';
import { act } from 'react';
import { render, renderHook, cleanup, screen, fireEvent } from '@testing-library/react';
import type { AACItem, LearningState } from '../types';
import { DEFAULT_LEARNING, BUILT_IN_I_WANT_ID, I_WANT_KEY } from '../utils/learning';
import { useLearningCards } from '../utils/useLearningCards';
import LearningBoard, { learningScanStops } from '../components/learning/LearningBoard';

const card = (id: string, extra: Partial<AACItem> = {}): AACItem => ({
  id, profileId: 'p1', boardId: 'b1', label: id, imageUrl: '', category: 'root', createdAt: 0, ...extra,
});
const lib = ['a', 'b', 'c', 'd', 'e'].map(id => card(id));
const L = (patch: Partial<LearningState>): LearningState => ({ ...DEFAULT_LEARNING, favoriteIds: ['a', 'b', 'c'], ...patch });
const t = (k: string) => k;

const hook = (learning: LearningState | undefined, library = lib, random?: () => number) =>
  renderHook(() => useLearningCards({ learning, library, profileId: 'p1', boardId: 'b1', random }));

const board = (props: Partial<React.ComponentProps<typeof LearningBoard>> = {}) => {
  const onTap = vi.fn();
  const onUpdate = vi.fn();
  const onPickFavorites = vi.fn();
  render(
    <LearningBoard step={1} cards={[lib[0]]} glowId={null} litId={null} onTap={onTap} isEditMode={false}
      learning={L({})} onUpdate={onUpdate} onPickFavorites={onPickFavorites}
      selectionMode="release" dwellMs={600} t={t} {...props} />,
  );
  return { onTap, onUpdate, onPickFavorites };
};

describe('which cards the child sees', () => {
  afterEach(cleanup);

  it('steps 1 and 2 show one card: the chosen favorite', () => {
    expect(hook(L({ step: 1 })).result.current.cards.map(c => c.id)).toEqual(['a']);
    expect(hook(L({ step: 2, shownId: 'c' })).result.current.cards.map(c => c.id)).toEqual(['c']);
  });

  it('step 3 shows choiceCount cards and reshuffles after a tap', () => {
    const { result } = hook(L({ step: 3, choiceCount: 3 }), lib, () => 0);
    const before = result.current.cards.map(c => c.id);
    expect([...before].sort()).toEqual(['a', 'b', 'c']);
    act(() => result.current.afterTap(result.current.cards[0]));
    const after = result.current.cards.map(c => c.id);
    expect([...after].sort()).toEqual(['a', 'b', 'c']);
    expect(after).not.toEqual(before);
  });

  it('step 3 keeps its order when shuffle is off', () => {
    const { result } = hook(L({ step: 3, choiceCount: 3, shuffle: false }), lib, () => 0);
    act(() => result.current.afterTap(result.current.cards[0]));
    expect(result.current.cards.map(c => c.id)).toEqual(['a', 'b', 'c']);
  });

  it('step 4 shows the favorites and "I want", built-in when the child has none', () => {
    const r = hook(L({ step: 4 })).result.current;
    expect(r.cards.map(c => c.id)).toEqual(['a', 'b', 'c']);
    expect(r.iWant?.id).toBe(BUILT_IN_I_WANT_ID);
    const own = card('iw', { labelKey: I_WANT_KEY });
    expect(hook(L({ step: 4 }), [...lib, own]).result.current.iWant?.id).toBe('iw');
    expect(hook(L({ step: 3 })).result.current.iWant).toBeUndefined();
  });

  it('shows nothing when learning steps are off', () => {
    expect(hook(undefined).result.current.cards).toEqual([]);
  });

  it('a deleted favorite drops out; with none left, there are no cards', () => {
    expect(hook(L({ step: 1, favoriteIds: ['gone', 'b'] })).result.current.cards.map(c => c.id)).toEqual(['b']);
    expect(hook(L({ step: 3, favoriteIds: ['gone'] })).result.current.cards).toEqual([]);
  });

  it('a tapped card pops and settles back within a second', () => {
    vi.useFakeTimers();
    try {
      const { result } = hook(L({ step: 1 }));
      act(() => result.current.afterTap(result.current.cards[0]));
      expect(result.current.glowId).toBe('a');
      act(() => { vi.advanceTimersByTime(300); });
      expect(result.current.glowId).toBe('a');
      act(() => { vi.advanceTimersByTime(400); });
      expect(result.current.glowId).toBeNull();
    } finally {
      vi.useRealTimers();
    }
  });
});

describe('the learning screen', () => {
  afterEach(cleanup);

  it('step 1 shows one big card, and a tap reaches onTap', () => {
    const { onTap } = board();
    const btn = screen.getByRole('button', { name: 'a' });
    fireEvent.click(btn);
    expect(onTap).toHaveBeenCalledWith(lib[0]);
  });

  it('only the tapped card is marked to glow', () => {
    board({ step: 3, cards: lib.slice(0, 2), glowId: 'b' });
    const glows = (name: string) => screen.getByRole('button', { name }).closest('[data-part="cell"]')!.hasAttribute('data-glow');
    expect([glows('a'), glows('b')]).toEqual([false, true]);
  });

  it('step 4 puts "I want" before the favorites', () => {
    const iWant = card(BUILT_IN_I_WANT_ID, { label: 'I want', labelKey: I_WANT_KEY });
    board({ step: 4, cards: lib.slice(0, 2), iWant });
    const names = screen.getAllByRole('button').map(b => b.getAttribute('aria-label'));
    expect(names.slice(0, 3)).toEqual([I_WANT_KEY, 'a', 'b']);
  });

  it('parent mode shows the favorite picker strip in step 1, child mode does not', () => {
    const { onUpdate } = board({ isEditMode: true, learning: L({ step: 1 }), favorites: lib.slice(0, 3) });
    fireEvent.click(screen.getByRole('button', { name: 'c', pressed: false }));
    expect(onUpdate).toHaveBeenCalledWith({ shownId: 'c' });
    cleanup();
    board({ isEditMode: false, favorites: lib.slice(0, 3) });
    expect(screen.queryByRole('button', { name: 'c' })).toBeNull();
  });

  it('parent mode in step 3 sets how many cards and the shuffle', () => {
    const { onUpdate } = board({ step: 3, cards: lib.slice(0, 2), isEditMode: true, learning: L({ step: 3 }) });
    fireEvent.click(screen.getByRole('button', { name: '4' }));
    expect(onUpdate).toHaveBeenCalledWith({ choiceCount: 4 });
    fireEvent.click(screen.getByRole('switch', { name: 'learning.shuffle_label' }));
    expect(onUpdate).toHaveBeenCalledWith({ shuffle: false });
  });

  it('with every favorite deleted, the child sees no cards and the parent sees the pick prompt', () => {
    board({ cards: [] });
    expect(screen.queryAllByRole('button')).toHaveLength(0);
    cleanup();
    const { onPickFavorites } = board({ cards: [], isEditMode: true });
    expect(screen.getByText('learning.need_favorites')).toBeTruthy();
    fireEvent.click(screen.getByRole('button', { name: 'learning.pick_favorites' }));
    expect(onPickFavorites).toHaveBeenCalled();
  });

  it('step 3 asks the parent for more favorites when there are fewer than the cards to choose from', () => {
    const { onPickFavorites } = board({ step: 3, cards: lib.slice(0, 1), isEditMode: true, learning: L({ step: 3, choiceCount: 3 }) });
    expect(screen.getByText('learning.need_more')).toBeTruthy();
    fireEvent.click(screen.getByRole('button', { name: 'learning.pick_favorites' }));
    expect(onPickFavorites).toHaveBeenCalled();
    cleanup();
    board({ step: 3, cards: lib.slice(0, 1), isEditMode: false, learning: L({ step: 3, choiceCount: 3 }) });
    expect(screen.queryByText('learning.need_more')).toBeNull();
  });
});

describe('scanning the learning screen', () => {
  const handlers = { onTap: vi.fn(), onSpeak: vi.fn(), onBackspace: vi.fn(), onClear: vi.fn() };

  it('walks only the learning cards', () => {
    expect(learningScanStops(3, lib.slice(0, 2), undefined, 0, handlers).map(s => s.id)).toEqual(['learn:a', 'learn:b']);
  });

  it('step 4 adds "I want" and, with a sentence, the strip controls first', () => {
    const iWant = card(BUILT_IN_I_WANT_ID);
    const ids = learningScanStops(4, lib.slice(0, 1), iWant, 1, handlers).map(s => s.id);
    expect(ids).toEqual(['ctl:speak', 'ctl:backspace', 'ctl:clear', `learn:${BUILT_IN_I_WANT_ID}`, 'learn:a']);
  });

  it('selecting a stop taps that card', () => {
    const stops = learningScanStops(1, [lib[0]], undefined, 0, handlers);
    stops[0].onSelect();
    expect(handlers.onTap).toHaveBeenCalledWith(lib[0]);
  });
});
