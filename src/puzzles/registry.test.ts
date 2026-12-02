import { describe, expect, it } from 'vitest';
import { PUZZLES, puzzleByKind } from './registry';

describe('registry', () => {
  it('finds puzzles by kind', () => {
    expect(puzzleByKind('sudoku')?.name).toBe('Sudoku');
    expect(puzzleByKind('nope')).toBeUndefined();
    expect(new Set(PUZZLES.map((p) => p.kind)).size).toBe(PUZZLES.length);
  });
});
