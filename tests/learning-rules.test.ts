import { describe, it, expect } from 'vitest';
import type { AACItem, AppSettings } from '../types';
import {
  DEFAULT_LEARNING, I_WANT_KEY, BUILT_IN_I_WANT_ID,
  liveFavorites, shownFavorite, choiceCards, shuffleOrder, findIWantCard, builtInIWant,
  speaksOnTap, usesChildScreen, nextStep, favoritePicks,
} from '../utils/learning';
import { SEED_PICTOGRAMS } from '../utils/seedPictograms';

const card = (id: string, extra: Partial<AACItem> = {}): AACItem => ({
  id, profileId: 'p1', boardId: 'b1', label: id, imageUrl: '', category: 'root', createdAt: 0, ...extra,
});

describe('learning step rules', () => {
  it('drops favorites whose card was deleted, keeping order', () => {
    const l = { ...DEFAULT_LEARNING, favoriteIds: ['a', 'gone', 'b'] };
    expect(liveFavorites(l, [card('b'), card('a')]).map(c => c.id)).toEqual(['a', 'b']);
  });

  it('the picker starts from favorites that still exist, so deleted ones never fill it up', () => {
    const l = { ...DEFAULT_LEARNING, favoriteIds: ['g1', 'a', 'g2', 'g3', 'g4'] };
    expect(favoritePicks(l, [card('a')])).toEqual(['a']);
    expect(favoritePicks(undefined, [card('a')])).toEqual([]);
  });

  it('shows the chosen favorite, or the first live one when it was deleted', () => {
    const lib = [card('a'), card('b')];
    expect(shownFavorite({ ...DEFAULT_LEARNING, favoriteIds: ['a', 'b'], shownId: 'b' }, lib)?.id).toBe('b');
    expect(shownFavorite({ ...DEFAULT_LEARNING, favoriteIds: ['a', 'b'], shownId: 'gone' }, lib)?.id).toBe('a');
    expect(shownFavorite({ ...DEFAULT_LEARNING, favoriteIds: ['gone'] }, lib)).toBeUndefined();
  });

  it('offers choiceCount favorites, or fewer when fewer exist', () => {
    const lib = ['a', 'b', 'c'].map(id => card(id));
    expect(choiceCards({ ...DEFAULT_LEARNING, favoriteIds: ['a', 'b', 'c'], choiceCount: 2 }, lib)).toHaveLength(2);
    expect(choiceCards({ ...DEFAULT_LEARNING, favoriteIds: ['a', 'b', 'c'], choiceCount: 5 }, lib)).toHaveLength(3);
  });

  it('a shuffle always moves something when there are two or more cards', () => {
    const ids = ['a', 'b', 'c'];
    for (const r of [0, 0.5, 0.999]) {
      const out = shuffleOrder(ids, () => r);
      expect([...out].sort()).toEqual(ids);
      expect(out).not.toEqual(ids);
    }
    expect(shuffleOrder(['a'], Math.random)).toEqual(['a']);
    expect(shuffleOrder([], Math.random)).toEqual([]);
  });

  it('finds "I want" by its key on this board first, even if renamed', () => {
    const other = card('x', { labelKey: I_WANT_KEY, boardId: 'b2' });
    const here = card('y', { labelKey: I_WANT_KEY, boardId: 'b1', label: 'Gimme' });
    expect(findIWantCard([other, here], 'b1')?.id).toBe('y');
    expect(findIWantCard([other], 'b1')?.id).toBe('x');
    expect(findIWantCard([card('z')], 'b1')).toBeUndefined();
  });

  it('the built-in "I want" uses the starter picture and key', () => {
    const c = builtInIWant('p1', 'b1');
    expect(c.id).toBe(BUILT_IN_I_WANT_ID);
    expect(c.labelKey).toBe(I_WANT_KEY);
    expect(c.imageUrl).toBe(SEED_PICTOGRAMS.iWant);
    expect(c.profileId).toBe('p1');
    expect(c.boardId).toBe('b1');
  });

  it('speak on tap: on by default, off only when no access method needs sound', () => {
    const base = { voicePitch: 1, voiceRate: 1, gridColumns: 'medium', language: 'en', maxSentenceLength: 0, autoClearSentence: false } as AppSettings;
    expect(speaksOnTap(base)).toBe(true);
    expect(speaksOnTap({ ...base, speakOnTap: false })).toBe(false);
    expect(speaksOnTap({ ...base, speakOnTap: false, auditoryPreview: true })).toBe(true);
    expect(speaksOnTap({ ...base, speakOnTap: false, scan: { mode: 'linear', rateMs: 1000, auto: true } })).toBe(true);
    expect(speaksOnTap({ ...base, speakOnTap: false, scan: { mode: 'off', rateMs: 1000, auto: true } })).toBe(false);
  });

  it('steps: child screen for 1 to 4 only, next step stops at 6', () => {
    expect(usesChildScreen(undefined)).toBe(false);
    expect(usesChildScreen({ ...DEFAULT_LEARNING, step: 4 })).toBe(true);
    expect(usesChildScreen({ ...DEFAULT_LEARNING, step: 5 })).toBe(false);
    expect(usesChildScreen({ ...DEFAULT_LEARNING, enabled: false })).toBe(false);
    expect(nextStep(3)).toBe(4);
    expect(nextStep(6)).toBe(6);
  });
});
