import type { AACItem, Category } from '../types';
import { nextRailSlot } from './rail.ts';

type Cell = (AACItem & { type?: 'card' }) | (Category & { type: 'folder' }) | null;

/** Where a card is shown: its cell in a folder, or its position in the side panel. */
export interface Place {
  id: string;
  zone: 'grid' | 'rail';
  /** The card's folder. A panel card keeps one too: it can give the card its color. */
  category: string;
  slot: number;
}

const ROOT = 'root';

/**
 * Decide which records to write when a card is dropped across the line between
 * the side panel and the board.
 *
 * On a card, the two trade places. On an empty cell, or just past the last
 * panel card (`toIndex` = the panel's length), the card moves there. Dropping
 * on a folder is not decided here. Nothing else moves on the board; the panel
 * has no gaps, so it closes up when a card leaves it.
 *
 * As in planGridMove, an item shown away from its stored slot is written to
 * the cell it is shown in, so that it cannot jump when the board reloads.
 */
export function planPanelMove(
  cells: Cell[],
  rail: AACItem[],
  itemId: string,
  toZone: 'grid' | 'rail',
  toIndex: number,
  folderId: string,
): { cards: AACItem[]; folders: Category[] } {
  const none = { cards: [], folders: [] };
  const railAt = toZone === 'grid' ? rail.findIndex(i => i.id === itemId) : toIndex;
  const cellAt = toZone === 'grid' ? toIndex : cells.findIndex(c => c?.id === itemId);
  if (railAt < 0 || railAt > rail.length || cellAt < 0 || cellAt >= cells.length) return none;

  const inCell = cells[cellAt];
  if (inCell?.type === 'folder') return none;
  const inRail = rail[railAt] as AACItem | undefined;

  const cards: AACItem[] = [];
  const folders: Category[] = [];

  if (inCell) {
    const { type: _type, ...card } = inCell;
    const slot = inRail ? railAt : rail.length ? nextRailSlot(rail, rail[0].boardId) : 0;
    cards.push({ ...card, isCore: true, slot });
  }
  if (inRail) cards.push({ ...inRail, isCore: false, category: folderId, slot: cellAt });

  // A trade puts a card in the middle of the panel, so the numbers around it
  // must say exactly where that is.
  if (inCell && inRail) {
    rail.forEach((c, i) => { if (i !== railAt && c.slot !== i) cards.push({ ...c, slot: i }); });
  }
  cells.forEach((c, i) => {
    if (!c || i === cellAt || c.slot === i) return;
    const { type, ...item } = c;
    if (type === 'folder') folders.push({ ...item, slot: i } as Category);
    else cards.push({ ...item, slot: i } as AACItem);
  });
  return { cards, folders };
}

/**
 * Decide which cards to write to put `places` back.
 *
 * Works from what is saved now, since things may have changed since the move.
 * A deleted card stays deleted, a card whose folder is gone goes home, and one
 * whose cell was taken gets the first free one, so no other card is pushed out.
 */
export function planRestore(
  library: AACItem[],
  categories: Category[],
  boardId: string,
  places: Place[],
): AACItem[] {
  const returning = new Set(places.map(p => p.id));
  const staying = library.filter(i => i.boardId === boardId && !returning.has(i.id));
  const out: AACItem[] = [];

  const rail = staying.filter(i => i.isCore).sort((a, b) => (a.slot ?? 0) - (b.slot ?? 0));
  const backInRail = places.filter(p => p.zone === 'rail').sort((a, b) => a.slot - b.slot);
  let railChanged = false;
  for (const p of backInRail) {
    const card = library.find(i => i.id === p.id);
    if (!card) continue;
    rail.splice(p.slot, 0, { ...card, isCore: true, category: p.category, slot: undefined });
    railChanged = true;
  }
  if (railChanged) rail.forEach((c, i) => { if (c.slot !== i) out.push({ ...c, slot: i }); });

  const taken = new Map<string, Set<number>>();
  const takenIn = (folderId: string) => {
    let slots = taken.get(folderId);
    if (!slots) {
      slots = new Set(
        [
          ...staying.filter(i => !i.isCore && i.category === folderId),
          ...categories.filter(c => c.boardId === boardId && (c.parentId || ROOT) === folderId),
        ].map(i => i.slot).filter((s): s is number => typeof s === 'number'),
      );
      taken.set(folderId, slots);
    }
    return slots;
  };
  for (const p of places) {
    const card = library.find(i => i.id === p.id);
    if (!card || p.zone !== 'grid') continue;
    const category = categories.some(c => c.id === p.category) ? p.category : ROOT;
    const slots = takenIn(category);
    let slot = p.slot;
    if (slots.has(slot)) { slot = 0; while (slots.has(slot)) slot++; }
    slots.add(slot);
    out.push({ ...card, isCore: false, category, slot });
  }
  return out;
}
