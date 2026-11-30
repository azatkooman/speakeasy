import { useEffect, useState } from 'react';

/**
 * Smallest a cell may get before its label clips and its symbol collapses.
 * Below roughly this width a card stops being readable, which for a
 * communication board means it stops working.
 */
export const MIN_CELL_PX = 78;

/**
 * Below this short edge the device is a phone. Same boundary as Tailwind's `sm`,
 * which is what decided the phone layout before 2.0.
 */
export const PHONE_SHORT_EDGE_PX = 640;

/**
 * A phone gets its own floor. The card sizes here are a choice the person made
 * (Small exists to fit more words on screen), and 78px would collapse Small
 * into Medium on most phones. That was the bug this file had in 2.0.
 */
export const MIN_PHONE_CELL_PX = 56;

/**
 * Columns a phone shows for a board, by the size the board was set to.
 *
 * Restores the 1.3 phone layout: Small 4, Medium 3, Large 2 per row. In 2.0 the
 * board's fixed grid (8 / 6 / 4) was clamped to what fits at 78px per cell,
 * which on a ~412px phone is 4 for all three, so Card Size did nothing at all.
 * A user reported it and remembered the old mapping exactly.
 *
 * Read from the board's own column count, because grid size is a property of
 * the board. Anything that is not one of the three presets lands on the
 * nearest of them.
 */
export const phoneColsFor = (boardCols: number): number =>
  boardCols <= 4 ? 2 : boardCols <= 6 ? 3 : 4;

/**
 * How many columns to render. Pure, so the layout rules can be tested without
 * a window.
 *
 * The column count is derived from the SHORTER edge of the screen, which is the
 * same in portrait and landscape, so rotating the device can never move a
 * card. A layout that differs between a phone and a tablet is fine: one person
 * on one device sees one stable arrangement. A layout that changes on the same
 * device, mid-session, is what breaks motor memory.
 *
 * - Phone: the 1.3 mapping, guarded only against screens too narrow for it.
 * - Tablet: the board's own fixed grid, clamped so cells stay readable.
 *
 * Slots are never touched; only the width at which the grid wraps differs.
 */
export const renderedColsFor = (boardCols: number, shortEdge: number, reservedPx = 0): number => {
  const available = shortEdge - reservedPx;
  if (shortEdge < PHONE_SHORT_EDGE_PX) {
    const fits = Math.floor(available / MIN_PHONE_CELL_PX);
    return Math.max(1, Math.min(phoneColsFor(boardCols), fits));
  }
  const fits = Math.floor(available / MIN_CELL_PX);
  return Math.max(1, Math.min(boardCols, fits));
};

export const useRenderedCols = (boardCols: number, reservedPx = 0): number => {
  const compute = () => {
    if (typeof window === 'undefined') return boardCols;
    // Rotation-invariant: the shorter edge of the device, not of the viewport.
    const shortEdge = Math.min(window.innerWidth, window.innerHeight);
    return renderedColsFor(boardCols, shortEdge, reservedPx);
  };

  const [cols, setCols] = useState(compute);

  useEffect(() => {
    const onResize = () => setCols(compute());
    onResize();
    window.addEventListener('resize', onResize);
    window.addEventListener('orientationchange', onResize);
    return () => {
      window.removeEventListener('resize', onResize);
      window.removeEventListener('orientationchange', onResize);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [boardCols, reservedPx]);

  return cols;
};
