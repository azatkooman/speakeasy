import { describe, it, expect } from 'vitest';
import { isRailShown, nextRailSlot } from '../utils/rail';

describe('whether a board shows its side column', () => {
  it('shows it on a board saved before the setting existed', () => {
    expect(isRailShown(undefined)).toBe(true);
    expect(isRailShown({})).toBe(true);
  });

  it('follows the setting when it is there', () => {
    expect(isRailShown({ showRail: true })).toBe(true);
    expect(isRailShown({ showRail: false })).toBe(false);
  });
});

describe('where a newly pinned card goes in the side column', () => {
  const lib = [
    { boardId: 'b1', isCore: true, slot: 0 },
    { boardId: 'b1', isCore: true, slot: 4 },
    { boardId: 'b1', slot: 9 },
    { boardId: 'b2', isCore: true, slot: 20 },
  ];

  it('goes after the last side card on this board, even when the column is hidden', () => {
    // A hidden column shows no cards, but its cards still hold their slots.
    // Counting only what is shown gave slot 0, which tied with the first word.
    expect(nextRailSlot(lib, 'b1')).toBe(5);
  });

  it('starts at 0 on a board with no side cards', () => {
    expect(nextRailSlot(lib, 'b3')).toBe(0);
  });
});
