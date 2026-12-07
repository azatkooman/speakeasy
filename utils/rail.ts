import type { Board } from '../types';

/**
 * Whether a board shows its side column (the core-word rail). A board saved
 * before the setting existed has no field, and keeps its column.
 */
export const isRailShown = (board?: Pick<Board, 'showRail'>): boolean => board?.showRail !== false;
