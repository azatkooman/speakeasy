import { describe, it, expect } from 'vitest';
import { planPanelMove, planRestore } from '../utils/panelMoves';
import type { AACItem, Category } from '../types';

const card = (id: string, slot: number | undefined, extra: object = {}) =>
  ({ id, boardId: 'b1', label: id, category: 'root', slot, ...extra }) as AACItem;
const side = (id: string, slot: number | undefined, extra: object = {}) => card(id, slot, { isCore: true, ...extra });
const cell = (item: AACItem) => ({ ...item, type: 'card' as const });
const folder = (id: string, slot: number) =>
  ({ id, boardId: 'b1', label: id, slot, type: 'folder' }) as unknown as Category & { type: 'folder' };

/** Only what a move may change, by id. */
const places = (items: AACItem[]) =>
  Object.fromEntries(items.map(i => [i.id, [i.isCore ? 'rail' : i.category, i.slot]]));

describe('planPanelMove', () => {
  const rail = [side('yes', 0), side('no', 1), side('stop', 2)];
  const cells = [cell(card('a', 0, { category: 'food' })), null, folder('f', 2)];

  it('panel to an empty cell writes that card only, into the open folder', () => {
    const plan = planPanelMove(cells, rail, 'no', 'grid', 1, 'food');
    expect(places(plan.cards)).toEqual({ no: ['food', 1] });
    expect(plan.folders).toEqual([]);
  });

  it('panel onto a card trades places', () => {
    expect(places(planPanelMove(cells, rail, 'no', 'grid', 0, 'food').cards))
      .toEqual({ no: ['food', 0], a: ['rail', 1] });
  });

  it('board onto a panel card trades places', () => {
    expect(places(planPanelMove(cells, rail, 'a', 'rail', 2, 'food').cards))
      .toEqual({ a: ['rail', 2], stop: ['food', 0] });
  });

  it('board to the end of the panel writes that card only', () => {
    expect(places(planPanelMove(cells, rail, 'a', 'rail', 3, 'food').cards)).toEqual({ a: ['rail', 3] });
  });

  it('joins after the last card even when the panel has holes in its numbers', () => {
    const holes = [side('yes', 4), side('no', 9)];
    const { cards } = planPanelMove(cells, holes, 'a', 'rail', 2, 'food');
    expect(places(cards)).toEqual({ a: ['rail', 10] });
  });

  it('keeps the panel order when two panel cards hold the same number', () => {
    const tied = [side('yes', 1), side('no', 1), side('stop', 1)];
    expect(places(planPanelMove(cells, tied, 'a', 'rail', 1, 'food').cards))
      .toEqual({ a: ['rail', 1], no: ['food', 0], yes: ['rail', 0], stop: ['rail', 2] });
  });

  it('pins board items shown away from their stored slot, folders too', () => {
    const odd = [cell(card('a', 0)), cell(card('b', 0)), folder('f', 0), null];
    const plan = planPanelMove(odd, rail, 'a', 'rail', 3, 'root');
    expect(places(plan.cards)).toEqual({ a: ['rail', 3], b: ['root', 1] });
    expect(plan.folders).toEqual([{ ...folder('f', 2), type: undefined }].map(({ type: _t, ...f }) => f));
    expect(plan.cards[0]).not.toHaveProperty('type');
  });

  it('refuses folders, unknown cards and places that do not exist', () => {
    const none = { cards: [], folders: [] };
    expect(planPanelMove(cells, rail, 'f', 'rail', 0, 'root')).toEqual(none);
    expect(planPanelMove(cells, rail, 'yes', 'grid', 2, 'root')).toEqual(none);
    expect(planPanelMove(cells, rail, 'nope', 'grid', 1, 'root')).toEqual(none);
    expect(planPanelMove(cells, rail, 'yes', 'grid', 9, 'root')).toEqual(none);
    expect(planPanelMove(cells, rail, 'a', 'rail', 4, 'root')).toEqual(none);
  });
});

describe('planRestore', () => {
  const back = (library: AACItem[], wanted: Parameters<typeof planRestore>[3], cats: Category[] = []) =>
    places(planRestore(library, cats, 'b1', wanted));

  it('puts a card back between the same two panel cards', () => {
    expect(back([side('yes', 0), card('no', 5), side('stop', 2)],
      [{ id: 'no', zone: 'rail', category: 'root', slot: 1 }])).toEqual({ no: ['rail', 1] });
  });

  it('undoes a trade', () => {
    expect(back([side('yes', 0), side('a', 1), card('no', 4)], [
      { id: 'no', zone: 'rail', category: 'root', slot: 1 },
      { id: 'a', zone: 'grid', category: 'root', slot: 4 },
    ])).toEqual({ no: ['rail', 1], a: ['root', 4] });
  });

  it('uses a free cell when the old one was taken meanwhile', () => {
    expect(back([side('a', 0), card('new', 0), card('b', 1)],
      [{ id: 'a', zone: 'grid', category: 'root', slot: 0 }])).toEqual({ a: ['root', 2] });
  });

  it('goes home when the old folder was deleted meanwhile, and skips a deleted card', () => {
    expect(back([side('a', 0)], [
      { id: 'a', zone: 'grid', category: 'gone', slot: 3 },
      { id: 'deleted', zone: 'grid', category: 'root', slot: 0 },
    ])).toEqual({ a: ['root', 3] });
  });

  it('leaves other boards alone', () => {
    expect(back([side('other', 0, { boardId: 'b2' }), card('a', 1)],
      [{ id: 'a', zone: 'rail', category: 'root', slot: 0 }])).toEqual({ a: ['rail', 0] });
  });
});
