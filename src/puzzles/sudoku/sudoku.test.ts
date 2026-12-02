import { describe, expect, it } from 'vitest';
import { createRandom } from '../random';
import { seedFor } from '../code';
import {
  CLUE_RANGE,
  SUDOKU_LEVELS,
  countClues,
  generateSudoku,
  type SudokuLevel,
} from './generate';
import { countSolutions, solvableBySingles } from './solver';

const LETTERS = 'ABCDEFGHJKLMNPQRSTUVWXYZ';
const CODES = Array.from({ length: 30 }, (_, i) =>
  [i, i * 3 + 1, i * 7 + 2, i * 5 + 3].map((n) => LETTERS.charAt(n % LETTERS.length)).join(''),
);

function make(level: SudokuLevel, code: string) {
  return generateSudoku(level, createRandom(seedFor('sudoku', code)));
}

function validSolution(grid: readonly number[]): boolean {
  const ok = (cells: number[]) => [...cells].sort().join('') === '123456789';
  for (let u = 0; u < 9; u++) {
    const row = Array.from({ length: 9 }, (_, k) => grid[u * 9 + k] ?? 0);
    const col = Array.from({ length: 9 }, (_, k) => grid[k * 9 + u] ?? 0);
    const box = Array.from(
      { length: 9 },
      (_, k) => grid[(Math.floor(u / 3) * 3 + Math.floor(k / 3)) * 9 + (u % 3) * 3 + (k % 3)] ?? 0,
    );
    if (!ok(row) || !ok(col) || !ok(box)) return false;
  }
  return true;
}

describe('sudoku solver', () => {
  it('counts the solutions of an empty grid up to the limit', () => {
    expect(countSolutions(new Array<number>(81).fill(0), 2)).toBe(2);
  });

  it('rejects contradictory givens', () => {
    const grid = new Array<number>(81).fill(0);
    grid[0] = 5;
    grid[1] = 5;
    expect(countSolutions(grid, 2)).toBe(0);
  });
});

describe.each(SUDOKU_LEVELS)('sudoku generator, level %s', (level) => {
  const puzzles = CODES.map((code) => make(level, code));

  it('has a unique, valid solution consistent with the givens', () => {
    for (const puzzle of puzzles) {
      expect(countSolutions(puzzle.givens, 2)).toBe(1);
      expect(validSolution(puzzle.solution)).toBe(true);
      puzzle.givens.forEach((digit, i) => {
        if (digit !== 0) expect(puzzle.solution[i]).toBe(digit);
      });
    }
  });

  it('keeps the clue count inside the level range', () => {
    const { min, max } = CLUE_RANGE[level];
    for (const puzzle of puzzles) {
      const clues = countClues(puzzle.givens);
      expect(clues).toBeGreaterThanOrEqual(min);
      expect(clues).toBeLessThanOrEqual(max);
    }
  });

  it('is deterministic', () => {
    expect(make(level, 'K7Q2')).toEqual(make(level, 'K7Q2'));
    expect(make(level, 'K7Q2')).not.toEqual(make(level, 'K7Q3'));
  });

  it('generates fast', () => {
    const codes = CODES.slice(0, 20);
    let total = 0;
    let slowest = 0;
    for (const code of codes) {
      const start = performance.now();
      make(level, code);
      const elapsed = performance.now() - start;
      total += elapsed;
      slowest = Math.max(slowest, elapsed);
    }
    expect(total / codes.length).toBeLessThan(250);
    expect(slowest).toBeLessThan(1000);
  });
});

describe('sudoku grading', () => {
  it('easy puzzles fall to singles alone', () => {
    for (const code of CODES.slice(0, 10)) {
      expect(solvableBySingles(make('easy', code).givens)).toBe(true);
    }
  });
});
