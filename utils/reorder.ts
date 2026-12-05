/**
 * Decide which records to write when a card is dropped on a new cell.
 *
 * The board uses fixed slots. A drop swaps with the card in the target cell,
 * or moves into an empty cell and leaves a gap behind. Nothing else moves.
 */
export function planGridMove<T extends { id: string }>(
  cells: (T | null)[],
  itemId: string,
  toIndex: number
): { item: T; slot: number }[] {
  const from = cells.findIndex(c => c !== null && c.id === itemId);
  if (from === -1 || toIndex === from || toIndex < 0 || toIndex >= cells.length) return [];

  const moving = cells[from] as T;
  const displaced = cells[toIndex];
  const plan = [{ item: moving, slot: toIndex }];
  if (displaced) plan.push({ item: displaced, slot: from });
  return plan;
}

/** The core rail has no gaps. A drop swaps two items. Returns the new order, or null for a no-op. */
export function planCoreMove<T extends { id: string }>(
  items: T[],
  itemId: string,
  toIndex: number
): T[] | null {
  const from = items.findIndex(i => i.id === itemId);
  if (from === -1 || toIndex === from || toIndex < 0 || toIndex >= items.length) return null;

  const order = [...items];
  [order[from], order[toIndex]] = [order[toIndex], order[from]];
  return order;
}
