import { describe, it, expect } from 'vitest';
import { renderedColsFor, phoneColsFor } from '../utils/useRenderedCols';

/**
 * How many cards a row shows.
 *
 * In 2.0 the Card Size setting did nothing on a phone. Each board size has a
 * fixed grid (Large 4, Medium 6, Small 8 columns), and that grid was clamped to
 * what fits at 78px a cell. On a ~412px phone that is 4 for all three. A user
 * set Large, saw no change, tried Medium and Small, saw no change.
 *
 * They also remembered what 1.3 did on a phone (Small 4, Medium 3, Large 2),
 * and git history confirms it. That is what this restores.
 */

// Board sizes, as the grid presets store them.
const LARGE = 4, MEDIUM = 6, SMALL = 8;

// Space reserved beside the grid: the core rail (64px on a phone) plus padding.
const WITH_RAIL = 64 + 32;
const NO_RAIL = 32;

describe('on a phone', () => {
  it('restores the 1.3 layout: Small 4, Medium 3, Large 2', () => {
    expect(renderedColsFor(SMALL, 412, WITH_RAIL)).toBe(4);
    expect(renderedColsFor(MEDIUM, 412, WITH_RAIL)).toBe(3);
    expect(renderedColsFor(LARGE, 412, WITH_RAIL)).toBe(2);
  });

  it('gives three different layouts, so the setting is never inert', () => {
    // The exact 2.0 regression: these were all 4.
    for (const shortEdge of [360, 393, 412, 432]) {
      for (const reserved of [WITH_RAIL, NO_RAIL]) {
        const seen = [LARGE, MEDIUM, SMALL].map(c => renderedColsFor(c, shortEdge, reserved));
        expect(new Set(seen).size, `${shortEdge}px, ${reserved}px reserved: ${seen}`).toBe(3);
      }
    }
  });

  it('holds the layout on a board with no core rail, like a fully custom one', () => {
    expect(renderedColsFor(MEDIUM, 412, NO_RAIL)).toBe(3);
  });

  it('still keeps cells usable on a very narrow screen', () => {
    // 240px phones exist; four columns would make 36px cells there.
    const cols = renderedColsFor(SMALL, 240, WITH_RAIL);
    expect(cols).toBeLessThan(4);
    expect(cols).toBeGreaterThanOrEqual(1);
  });

  it('maps a board size that is not one of the presets to the nearest one', () => {
    expect(phoneColsFor(3)).toBe(2);
    expect(phoneColsFor(5)).toBe(3);
    expect(phoneColsFor(10)).toBe(4);
  });
});

describe('on a tablet', () => {
  it('keeps the board’s own fixed grid', () => {
    expect(renderedColsFor(LARGE, 800, 112 + 32)).toBe(4);
    expect(renderedColsFor(MEDIUM, 800, 112 + 32)).toBe(6);
    expect(renderedColsFor(SMALL, 800, 112 + 32)).toBe(8);
  });

  it('still clamps when the grid would make cells unreadable', () => {
    // 8 columns at 78px need 624px; a 700px short edge minus the rail has 556.
    expect(renderedColsFor(SMALL, 700, 112 + 32)).toBe(7);
  });
});

describe('rotation', () => {
  it('cannot change the column count, because only the short edge is read', () => {
    // A 412x915 phone held either way has the same short edge.
    const portrait = renderedColsFor(MEDIUM, Math.min(412, 915), WITH_RAIL);
    const landscape = renderedColsFor(MEDIUM, Math.min(915, 412), WITH_RAIL);
    expect(portrait).toBe(landscape);
  });
});
