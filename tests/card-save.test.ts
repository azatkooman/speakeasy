import { describe, it, expect } from 'vitest';
import { slotForNewCard, keepLabelKey } from '../utils/cardSave';

/**
 * Two small decisions made when a card is saved.
 *
 * A new card made with "Always on screen" used to take a grid slot, which on
 * a fresh board equalled the slot of "No" in the side column. And any edit to
 * a starter card dropped its translation key, so changing only its sound
 * froze its label in the language of the day.
 */

const rail = Array.from({ length: 9 }, (_, i) => ({ boardId: 'b1', isCore: true, slot: i }));

describe('slotForNewCard', () => {
  it('puts a new pinned card at the end of the side column', () => {
    expect(slotForNewCard(true, rail, 'b1', 3)).toBe(9);
  });
  it('puts a new pinned card first on a board with no side column words', () => {
    expect(slotForNewCard(true, [], 'b1', 3)).toBe(0);
  });
  it('puts a new grid card in the first free cell', () => {
    expect(slotForNewCard(false, rail, 'b1', 3)).toBe(3);
    expect(slotForNewCard(undefined, rail, 'b1', 3)).toBe(3);
  });
});

describe('keepLabelKey', () => {
  it('keeps the translation when the label was not changed', () => {
    expect(keepLabelKey({ labelKey: 'vocab.go', label: 'go' }, 'go', 'go')).toBe('vocab.go');
  });
  it('drops it when the parent renamed the card', () => {
    expect(keepLabelKey({ labelKey: 'vocab.go', label: 'go' }, 'walk', 'go')).toBeUndefined();
  });
  it('has nothing to keep for a card the parent made', () => {
    expect(keepLabelKey({ label: 'Oma' }, 'Oma', 'Oma')).toBeUndefined();
  });
});
