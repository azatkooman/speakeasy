import { describe, it, expect } from 'vitest';
import { planGridMove, planCoreMove } from '../utils/reorder';

const mk = (id: string) => ({ id });
const [a, b, c, d] = ['a', 'b', 'c', 'd'].map(mk);

describe('planGridMove', () => {
  it('swaps two neighbours', () => {
    expect(planGridMove([a, b, c], 'a', 2)).toEqual([{ item: a, slot: 2 }, { item: c, slot: 0 }]);
  });

  it('moves into an empty cell and leaves a gap', () => {
    expect(planGridMove([a, null, b], 'a', 1)).toEqual([{ item: a, slot: 1 }]);
  });

  it('touches nothing else on a long move', () => {
    const cells = Array.from({ length: 12 }, (_, i) => mk(`i${i}`));
    expect(planGridMove(cells, 'i0', 11)).toHaveLength(2);
  });

  it('is a no-op on same cell, unknown id, or out of range', () => {
    const cells = [a, b, c];
    expect(planGridMove(cells, 'a', 0)).toEqual([]);
    expect(planGridMove(cells, 'zzz', 1)).toEqual([]);
    expect(planGridMove(cells, 'a', -1)).toEqual([]);
    expect(planGridMove(cells, 'a', cells.length)).toEqual([]);
  });
});

describe('planCoreMove', () => {
  it('swaps two rail items', () => {
    expect(planCoreMove([a, b, c, d], 'a', 3)).toEqual([d, b, c, a]);
    expect(planCoreMove([a, b, c, d], 'a', 0)).toBeNull();
  });
});
