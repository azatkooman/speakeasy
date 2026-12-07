import { describe, it, expect } from 'vitest';
import { isRailShown } from '../utils/rail';

describe('whether a board shows its side column', () => {
  it('shows it on a board saved before the setting existed', () => {
    expect(isRailShown(undefined)).toBe(true);
    expect(isRailShown({})).toBe(true);
  });

  it('follows the setting when it is there', () => {
    expect(isRailShown({ showRail: true })).toBe(true);
    expect(isRailShown({ showRail: false })).toBe(false);
  });
});
