import type { AACItem } from '../types.ts';
import { nextRailSlot } from './rail.ts';

/**
 * Where a brand-new card goes.
 *
 * A card made with "Always on screen" joins the end of the side column. It
 * used to take the first free grid slot, which can equal a slot a side column
 * word already holds; the side column is ordered by slot, so the two words
 * then shared a place ("No" and the new card) in no fixed order.
 */
export const slotForNewCard = (
  isCore: boolean | undefined,
  items: ReadonlyArray<{ boardId: string; isCore?: boolean; slot?: number }>,
  boardId: string,
  freeGridSlot: number,
): number => (isCore ? nextRailSlot(items, boardId) : freeGridSlot);

/**
 * Whether an edited starter card keeps following the app language.
 *
 * The editor shows a starter card's label in the current language. If the
 * parent saves without changing it (say, only the recording or picture
 * changed), the card keeps its translation key. Only a rename makes it the
 * parent's own wording.
 */
export const keepLabelKey = (
  old: Pick<AACItem, 'labelKey' | 'label'>,
  newLabel: string,
  translatedOldLabel: string,
): string | undefined =>
  old.labelKey && newLabel === translatedOldLabel ? old.labelKey : undefined;
