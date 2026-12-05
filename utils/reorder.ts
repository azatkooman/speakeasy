/**
 * Lay grid occupants out in fixed cells, one per slot.
 *
 * Each goes in its stored slot. One without a usable slot, or whose slot is
 * already taken, goes in the first free cell. The grid grows past the
 * declared size rather than leave anything unreachable.
 */
export function placeInSlots<T extends { slot?: number }>(occupants: T[], declared: number): (T | null)[] {
  const maxSlot = occupants.reduce((m, o) => Math.max(m, o.slot ?? 0), -1);
  const size = Math.max(declared, maxSlot + 1);

  const cells: (T | null)[] = new Array(size).fill(null);
  const overflow: T[] = [];
  occupants.forEach(o => {
    const s = o.slot;
    if (typeof s === 'number' && s >= 0 && s < size && cells[s] === null) cells[s] = o;
    else overflow.push(o);
  });
  overflow.forEach(o => {
    const free = cells.indexOf(null);
    if (free !== -1) cells[free] = o;
    else cells.push(o);
  });
  return cells;
}

/**
 * Decide which records to write when a card is dropped on a new cell.
 *
 * The board uses fixed slots. A drop swaps with the card in the target cell,
 * or moves into an empty cell and leaves a gap behind. Nothing else moves.
 *
 * To keep it that way, any other item shown in a cell that is not its stored
 * slot (it had none, or collided with another) is written to the cell it is
 * shown in. Otherwise freeing an earlier cell would let it jump there.
 */
export function planGridMove<T extends { id: string; slot?: number }>(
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

  cells.forEach((c, i) => {
    if (c && c !== moving && c !== displaced && c.slot !== i) plan.push({ item: c, slot: i });
  });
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
