import type { Board } from '../types';

/**
 * Whether a board shows its side column (the core-word rail). A board saved
 * before the setting existed has no field, and keeps its column.
 */
export const isRailShown = (board?: Pick<Board, 'showRail'>): boolean => board?.showRail !== false;

/**
 * The slot a card takes when it is pinned to the side column: after the last
 * side card on this board. Reads every side card, shown or not, because a
 * hidden column still holds its cards' slots; counting only what is on screen
 * would tie the new card with the first word and reorder the column.
 */
export const nextRailSlot = (
  items: ReadonlyArray<{ boardId: string; isCore?: boolean; slot?: number }>,
  boardId: string,
): number => {
  const slots = items.filter(i => i.boardId === boardId && i.isCore).map(i => i.slot ?? 0);
  return slots.length ? Math.max(...slots) + 1 : 0;
};
