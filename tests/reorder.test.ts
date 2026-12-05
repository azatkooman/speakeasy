import { describe, it, expect } from 'vitest';
import { planGridMove, planCoreMove, placeInSlots } from '../utils/reorder';

const mk = (id: string, slot?: number) => ({ id, slot });
/** A board whose stored slots match the cells they are shown in. */
const board = (...ids: (string | null)[]) => ids.map((id, i) => (id === null ? null : mk(id, i)));

describe('planGridMove', () => {
  it('swaps two neighbours', () => {
    const [a, b, c] = board('a', 'b', 'c');
    expect(planGridMove([a, b, c], 'a', 2)).toEqual([{ item: a, slot: 2 }, { item: c, slot: 0 }]);
  });

  it('moves into an empty cell and leaves a gap', () => {
    const cells = board('a', null, 'b');
    expect(planGridMove(cells, 'a', 1)).toEqual([{ item: cells[0], slot: 1 }]);
  });

  it('touches nothing else on a long move', () => {
    const cells = board(...Array.from({ length: 12 }, (_, i) => `i${i}`));
    expect(planGridMove(cells, 'i0', 11)).toHaveLength(2);
  });

  it('is a no-op on same cell, unknown id, or out of range', () => {
    const cells = board('a', 'b', 'c');
    expect(planGridMove(cells, 'a', 0)).toEqual([]);
    expect(planGridMove(cells, 'zzz', 1)).toEqual([]);
    expect(planGridMove(cells, 'a', -1)).toEqual([]);
    expect(planGridMove(cells, 'a', cells.length)).toEqual([]);
  });

  it('pins items shown away from their stored slot', () => {
    // b collides with a on slot 0 and has no slot at all; the board shows
    // them in the first free cells. Their shown cells get written down.
    const a = mk('a', 0), b = mk('b', 0), c = mk('c'), d = mk('d', 3);
    const cells = [a, b, c, d];
    expect(planGridMove(cells, 'd', 0)).toEqual([
      { item: d, slot: 0 },
      { item: a, slot: 3 },
      { item: b, slot: 1 },
      { item: c, slot: 2 },
    ]);
  });
});

describe('placeInSlots', () => {
  it('puts colliding and unslotted items in the first free cells', () => {
    const a = mk('a', 0), b = mk('b', 0), c = mk('c'), d = mk('d', 3);
    expect(placeInSlots([a, b, c, d], 4)).toEqual([a, b, c, d]);
  });

  it('grows past the declared size rather than hide anything', () => {
    const a = mk('a', 5), b = mk('b', 0);
    expect(placeInSlots([a, b], 2)).toEqual([b, null, null, null, null, a]);
  });
});

describe('a grid move, saved and shown again', () => {
  /** Write the plan into the stored items, then lay them out the way the board does. */
  const applyAndShow = (stored: { id: string; slot?: number }[], size: number, id: string, to: number) => {
    const plan = planGridMove(placeInSlots(stored, size), id, to);
    const saved = stored.map(s => {
      const write = plan.find(p => p.item.id === s.id);
      return write ? { ...s, slot: write.slot } : s;
    });
    return placeInSlots(saved, size).map(c => c?.id ?? null);
  };

  it('moves only the dragged card when an earlier cell holds a displaced item', () => {
    // a and b both claim slot 0, so b is shown in cell 1. Moving a away frees
    // cell 0; b must stay in cell 1, not jump into the gap.
    const stored = [mk('a', 0), mk('b', 0), mk('c', 2)];
    expect(placeInSlots(stored, 4).map(c => c?.id ?? null)).toEqual(['a', 'b', 'c', null]);
    expect(applyAndShow(stored, 4, 'a', 3)).toEqual([null, 'b', 'c', 'a']);
  });

  it('moves only the dragged card when an unslotted item fills a cell', () => {
    const stored = [mk('a', 0), mk('b'), mk('c', 2)];
    expect(applyAndShow(stored, 4, 'a', 3)).toEqual([null, 'b', 'c', 'a']);
  });
});

describe('planCoreMove', () => {
  it('swaps two rail items', () => {
    const [a, b, c, d] = ['a', 'b', 'c', 'd'].map(id => mk(id));
    expect(planCoreMove([a, b, c, d], 'a', 3)).toEqual([d, b, c, a]);
    expect(planCoreMove([a, b, c, d], 'a', 0)).toBeNull();
  });
});
