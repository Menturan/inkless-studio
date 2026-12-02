import { describe, expect, it, vi } from 'vitest';

// Hard 6 × 6 puzzles are generated many times over; the timing tests set their own limits.
vi.setConfig({ testTimeout: 60_000 });
import { skyscrapers, skyscrapersDefinition } from './definition';
import {
  SKYSCRAPER_LEVELS,
  SKYSCRAPER_SIZES,
  cluesOf,
  generateSkyscrapers,
  solveSkyscrapers,
  visibleCount,
  type EdgeClues,
  type SkyscraperLevel,
  type SkyscraperSize,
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

function make(size: SkyscraperSize, level: SkyscraperLevel, code: string) {
  return generateSkyscrapers(size, level, randomFor('skyscrapers', code));
}

const countClues = (clues: EdgeClues) =>
  [...clues.top, ...clues.bottom, ...clues.left, ...clues.right].filter((c) => c > 0).length;

/** Every Latin square of side n, found without the puzzle solver. */
const SQUARES = new Map(
  ([4, 5] as const).map((n) => [
    n,
    searchLatin({ n, allows: () => true, limit: Infinity }).map((grid) => ({
      grid,
      seen: cluesOf(grid, n),
    })),
  ]),
);

function matches(
  grid: readonly number[],
  n: number,
  clues: EdgeClues,
  givens: readonly number[],
  seen: EdgeClues = cluesOf(grid, n),
): boolean {
  if (givens.some((g, i) => g !== 0 && g !== grid[i])) return false;
  return (['top', 'bottom', 'left', 'right'] as const).every((side) =>
    clues[side].every((clue, k) => clue === 0 || clue === seen[side][k]),
  );
}

describe('skyscraper visibility', () => {
  it('counts the buildings seen from the start of a line', () => {
    expect(visibleCount([1, 2, 3, 4])).toBe(4);
    expect(visibleCount([4, 3, 2, 1])).toBe(1);
    expect(visibleCount([2, 1, 4, 3])).toBe(2);
  });

  it('solves a tiny puzzle', () => {
    const clues = {
      top: [1, 2, 2, 3],
      bottom: [4, 2, 2, 1],
      left: [1, 2, 3, 2],
      right: [4, 2, 1, 2],
    };
    const solutions = solveSkyscrapers(4, clues, new Array<number>(16).fill(0), 3);
    for (const grid of solutions) expect(matches(grid, 4, clues, [])).toBe(true);
  });
});

describe.each(SKYSCRAPER_SIZES)('skyscrapers generator, size %i', (size) => {
  describe.each(SKYSCRAPER_LEVELS)('level %s', (level) => {
    const puzzles = CODES.map((code) => make(size, level, code));

    it('has a unique solution consistent with its clues and givens', () => {
      for (const puzzle of puzzles) {
        const solutions = solveSkyscrapers(size, puzzle.clues, puzzle.givens, 2);
        expect(solutions).toHaveLength(1);
        expect(solutions[0]).toEqual(puzzle.solution);
        expect(matches(puzzle.solution, size, puzzle.clues, puzzle.givens)).toBe(true);
      }
    });

    it('has clues on all four sides only where they are true', () => {
      for (const puzzle of puzzles) {
        const full = cluesOf(puzzle.solution, size);
        for (const side of ['top', 'bottom', 'left', 'right'] as const) {
          expect(puzzle.clues[side]).toHaveLength(size);
          puzzle.clues[side].forEach((clue, k) => {
            if (clue !== 0) expect(clue).toBe(full[side][k]);
          });
        }
      }
    });

    if (level === 'hard') {
      it('gives no digits and few clues', () => {
        for (const puzzle of puzzles) {
          expect(puzzle.givens.every((g) => g === 0)).toBe(true);
          expect(countClues(puzzle.clues)).toBeLessThanOrEqual(3 * size);
        }
      });
    } else {
      it('keeps most clues', () => {
        for (const puzzle of puzzles) {
          expect(countClues(puzzle.clues)).toBeGreaterThanOrEqual(Math.floor(4 * size * 0.75));
          expect(puzzle.givens.filter((g) => g !== 0).length).toBeLessThanOrEqual(size * size);
        }
      });
    }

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

  it('hard has fewer clues than easy', () => {
    const total = (level: SkyscraperLevel) =>
      CODES.reduce((sum, code) => sum + countClues(make(size, level, code).clues), 0);
    expect(total('hard')).toBeLessThan(total('easy'));
  });
});

describe('skyscrapers uniqueness, checked by brute force', () => {
  it.each([4, 5] as const)('size %i', (size) => {
    const squares = SQUARES.get(size) ?? [];
    for (const level of SKYSCRAPER_LEVELS) {
      for (const code of CODES.slice(0, 8)) {
        const puzzle = make(size, level, code);
        const fitting = squares.filter(({ grid, seen }) =>
          matches(grid, size, puzzle.clues, puzzle.givens, seen),
        );
        expect(fitting.map(({ grid }) => grid)).toEqual([puzzle.solution]);
      }
    }
  });
});

describe('skyscrapers definition', () => {
  const largest = { size: 6, level: 'hard' } as const;

  it('parses broken settings to defaults', () => {
    expect(skyscrapers.parseSettings(undefined)).toEqual({ size: 5, level: 'easy' });
    expect(skyscrapers.parseSettings({ size: 7, level: 'x' })).toEqual({ size: 5, level: 'easy' });
  });

  it('composes a valid, small strip with answers at the bottom', () => {
    for (const size of SKYSCRAPER_SIZES) {
      for (const level of SKYSCRAPER_LEVELS) expectValidStrip(skyscrapers, { size, level });
    }
  });

  it('prints clues outside the grid on all four sides, inside the width', () => {
    const puzzle = make(6, 'easy', 'K7Q2');
    const build = skyscrapers.build(
      { size: 6, level: 'easy' },
      randomFor('skyscrapers', 'K7Q2'),
      contextFor(),
    );
    expect(fitsWidth(build.puzzle.elements, 352)).toBe(true);
    expect(fitsWidth(build.answers?.elements ?? [], 352)).toBe(true);
    const border = build.puzzle.elements.find(
      (e) => e.type === 'shape' && e.name === 'Grid border',
    );
    if (border?.type !== 'shape') throw new Error('no border');
    const cells = textsOf(build.puzzle.elements);
    const printed = cells.filter((t) => t.fontSize === 24);
    expect(printed).toHaveLength(countClues(puzzle.clues));
    expect(printed.some((t) => t.y + t.fontSize / 2 < border.y)).toBe(true);
    expect(printed.some((t) => t.y > border.y + border.height)).toBe(true);
    expect(printed.some((t) => t.x + t.width / 2 < border.x)).toBe(true);
    expect(printed.some((t) => t.x >= border.x + border.width)).toBe(true);
    for (const text of cells) expect(text.fontSize).toBeGreaterThanOrEqual(24);
  });

  it('shows given digits bold in the puzzle and every height in the answers', () => {
    const puzzle = make(6, 'easy', 'K7Q2');
    const build = skyscrapers.build(
      { size: 6, level: 'easy' },
      randomFor('skyscrapers', 'K7Q2'),
      contextFor(),
    );
    const digits = (elements: typeof build.puzzle.elements) =>
      textsOf(elements).filter((t) => t.fontSize > 24);
    expect(digits(build.puzzle.elements)).toHaveLength(puzzle.givens.filter((g) => g !== 0).length);
    expect(digits(build.answers?.elements ?? [])).toHaveLength(36);
  });

  it('labels with size and level and has Swedish and English texts', () => {
    expect(
      skyscrapers.build(largest, randomFor('skyscrapers', 'K7Q2'), contextFor('en')).label,
    ).toBe('6 × 6 · Hard');
    expect(
      skyscrapers.build(largest, randomFor('skyscrapers', 'K7Q2'), contextFor('sv')).label,
    ).toBe('6 × 6 · Svår');
    expect(skyscrapersDefinition.printedName('sv')).toBe('Skyskrapor');
    expect(skyscrapersDefinition.printedName('en')).toBe('Skyscrapers');
    for (const locale of ['sv', 'en'] as const) {
      expect(skyscrapersDefinition.rules(locale).text.length).toBeGreaterThan(40);
    }
  });
});
