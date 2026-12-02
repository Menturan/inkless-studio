import { describe, expect, it, vi } from 'vitest';

vi.setConfig({ testTimeout: 60_000 });
import { futoshiki, futoshikiDefinition } from './definition';
import {
  FUTOSHIKI_LEVELS,
  FUTOSHIKI_SIZES,
  generateFutoshiki,
  solveFutoshiki,
  type FutoshikiLevel,
  type FutoshikiPuzzle,
  type FutoshikiSize,
} from './generate';
import { searchLatin } from '../kenken/latin';
import {
  CODES,
  contextFor,
  expectValidStrip,
  fitsWidth,
  randomFor,
  textsOf,
  timeOver,
} from '../kenken/testKit';

function make(size: FutoshikiSize, level: FutoshikiLevel, code: string) {
  return generateFutoshiki(size, level, randomFor('futoshiki', code));
}

/** Every Latin square of side n, found without the puzzle solver. */
const SQUARES = new Map(
  ([4, 5] as const).map((n) => [n, searchLatin({ n, allows: () => true, limit: Infinity })]),
);

function satisfies(grid: readonly number[], puzzle: FutoshikiPuzzle): boolean {
  return (
    puzzle.givens.every((g, i) => g === 0 || g === grid[i]) &&
    puzzle.inequalities.every(({ small, large }) => (grid[small] ?? 0) < (grid[large] ?? 0))
  );
}

describe.each(FUTOSHIKI_SIZES)('futoshiki generator, size %i', (size) => {
  describe.each(FUTOSHIKI_LEVELS)('level %s', (level) => {
    const puzzles = CODES.map((code) => make(size, level, code));

    it('has a unique solution that satisfies the givens and every sign', () => {
      for (const puzzle of puzzles) {
        const solutions = solveFutoshiki(size, puzzle.givens, puzzle.inequalities, 2);
        expect(solutions).toHaveLength(1);
        expect(solutions[0]).toEqual(puzzle.solution);
        expect(satisfies(puzzle.solution, puzzle)).toBe(true);
      }
    });

    it('only compares neighbouring cells, once each', () => {
      for (const { inequalities } of puzzles) {
        const keys = inequalities.map(({ small, large }) => [small, large].sort().join('-'));
        expect(new Set(keys).size).toBe(keys.length);
        for (const { small, large } of inequalities) {
          const distance = Math.abs(small - large);
          expect(
            distance === 1
              ? Math.floor(small / size) === Math.floor(large / size)
              : distance === size,
          ).toBe(true);
        }
      }
    });

    it('is deterministic', () => {
      expect(make(size, level, 'K7Q2')).toEqual(make(size, level, 'K7Q2'));
      expect(make(size, level, 'K7Q2')).not.toEqual(make(size, level, 'K7Q3'));
    });

    it('generates fast', () => {
      const { average, slowest } = timeOver((code) => make(size, level, code));
      expect(average).toBeLessThan(250);
      expect(slowest).toBeLessThan(1000);
    });
  });

  it('easier levels give more givens and signs', () => {
    const total = (level: FutoshikiLevel, pick: (p: FutoshikiPuzzle) => number) =>
      CODES.reduce((sum, code) => sum + pick(make(size, level, code)), 0);
    const givens = (p: FutoshikiPuzzle) => p.givens.filter((g) => g !== 0).length;
    const signs = (p: FutoshikiPuzzle) => p.inequalities.length;
    expect(total('easy', givens)).toBeGreaterThan(total('medium', givens));
    expect(total('medium', givens)).toBeGreaterThanOrEqual(total('hard', givens));
    expect(total('easy', signs)).toBeGreaterThan(total('medium', signs));
    expect(total('medium', signs)).toBeGreaterThan(total('hard', signs));
  });
});

describe('futoshiki uniqueness, checked by brute force', () => {
  it.each([4, 5] as const)('size %i', (size) => {
    const squares = SQUARES.get(size) ?? [];
    for (const level of FUTOSHIKI_LEVELS) {
      for (const code of CODES.slice(0, 6)) {
        const puzzle = make(size, level, code);
        expect(squares.filter((grid) => satisfies(grid, puzzle))).toEqual([puzzle.solution]);
      }
    }
  });
});

describe('futoshiki definition', () => {
  it('parses broken settings to defaults', () => {
    expect(futoshiki.parseSettings(undefined)).toEqual({ size: 5, level: 'medium' });
    expect(futoshiki.parseSettings({ size: 3, level: 'x' })).toEqual({ size: 5, level: 'medium' });
  });

  it('composes a valid, small strip with answers at the bottom', () => {
    for (const size of FUTOSHIKI_SIZES) {
      for (const level of FUTOSHIKI_LEVELS) expectValidStrip(futoshiki, { size, level });
    }
  });

  it('draws one sign symbol per inequality between cells, inside the width', () => {
    const puzzle = make(6, 'easy', 'K7Q2');
    const build = futoshiki.build(
      { size: 6, level: 'easy' },
      randomFor('futoshiki', 'K7Q2'),
      contextFor(),
    );
    expect(fitsWidth(build.puzzle.elements, 352)).toBe(true);
    const signs = build.puzzle.elements.filter((e) => e.type === 'symbol');
    expect(signs).toHaveLength(puzzle.inequalities.length);
    expect(build.puzzle.elements.filter((e) => e.name === 'Cell box')).toHaveLength(36);
  });

  it('keeps digits at least 24 dots and shows every digit in the answers', () => {
    const build = futoshiki.build(
      { size: 6, level: 'hard' },
      randomFor('futoshiki', 'K7Q2'),
      contextFor(),
    );
    const digits = textsOf(build.answers?.elements ?? []);
    expect(digits).toHaveLength(36);
    for (const digit of digits) expect(digit.fontSize).toBeGreaterThanOrEqual(24);
  });

  it('labels with size and level and has Swedish and English texts', () => {
    const settings = { size: 4, level: 'easy' } as const;
    expect(futoshiki.build(settings, randomFor('futoshiki', 'K7Q2'), contextFor('en')).label).toBe(
      '4 × 4 · Easy',
    );
    expect(futoshiki.build(settings, randomFor('futoshiki', 'K7Q2'), contextFor('sv')).label).toBe(
      '4 × 4 · Lätt',
    );
    for (const locale of ['sv', 'en'] as const) {
      expect(futoshikiDefinition.printedName(locale)).toBe('Futoshiki');
      expect(futoshikiDefinition.rules(locale).text.length).toBeGreaterThan(40);
    }
  });
});
