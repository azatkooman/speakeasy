import { describe, it, expect } from 'vitest';
import { headlineProblem } from '../store/screenshots/fit.mjs';

describe('headlineProblem', () => {
  it('accepts a headline that fits in two lines', () => {
    expect(headlineProblem({ lines: 2, overflow: false, size: 88 })).toBeNull();
  });

  it('rejects three lines', () => {
    expect(headlineProblem({ lines: 3, overflow: false, size: 60 })).toMatch(/3 lines/);
  });

  it('rejects a headline still wider than its box at the smallest size', () => {
    expect(headlineProblem({ lines: 1, overflow: true, size: 48 })).toMatch(/too wide/);
  });
});
