import { describe, expect, it } from 'vitest';
import { documentContentSchema } from '../../document/schema';
import { seedFor } from '../code';
import { composePuzzle } from '../compose';
import { createRandom } from '../random';
import { slitherlink, slitherlinkSettingsSchema } from './definition';
import {
  SIZE_DIMENSIONS,
  SLITHERLINK_LEVELS,
  SLITHERLINK_SIZES,
  generateSlitherlink,
  type SlitherlinkLevel,
  type SlitherlinkSize,
} from './generate';
import { countSolutions, isSolution, solve, solvedByRules, topologyOf } from './solver';

const LETTERS = 'ABCDEFGHJKLMNPQRSTUVWXYZ';
const CODES = Array.from({ length: 30 }, (_, i) =>
  [i, i * 3 + 1, i * 7 + 2, i * 5 + 3].map((n) => LETTERS.charAt(n % LETTERS.length)).join(''),
);

function make(size: SlitherlinkSize, level: SlitherlinkLevel, code: string) {
  return generateSlitherlink(size, level, createRandom(seedFor('slitherlink', code)));
}

describe('slitherlink solver', () => {
  it('finds the single loop of a tiny puzzle', () => {
    // 2×2 cells, every cell has two sides on the outline of the whole square: one solution.
    const topology = topologyOf(2, 2);
    expect(countSolutions([2, 2, 2, 2], topology, 3)).toBe(1);
  });

  it('counts more than one loop for an empty puzzle', () => {
    expect(countSolutions([-1, -1, -1, -1], topologyOf(2, 2), 5)).toBeGreaterThan(1);
  });

  it('rejects clues that cannot be met', () => {
    expect(countSolutions([4, 4, -1, -1], topologyOf(2, 2), 2)).toBe(0);
  });
});

const COMBOS = SLITHERLINK_SIZES.flatMap((size) =>
  SLITHERLINK_LEVELS.map((level) => [size, level] as const),
);

describe.each(COMBOS)('slitherlink generator, %s, %s', (size, level) => {
  const puzzles = CODES.map((code) => make(size, level, code));
  const { cols, rows } = SIZE_DIMENSIONS[size];

  it('has dimensions as asked and a loop that satisfies every clue', () => {
    const topology = topologyOf(rows, cols);
    for (const puzzle of puzzles) {
      expect(puzzle.cols).toBe(cols);
      expect(puzzle.rows).toBe(rows);
      expect(puzzle.clues).toHaveLength(cols * rows);
      expect(isSolution(Int8Array.from(puzzle.loop), puzzle.clues, topology)).toBe(true);
    }
  });

  it('has exactly one solution, and it is the drawn loop', () => {
    const topology = topologyOf(rows, cols);
    for (const puzzle of puzzles) {
      const result = solve(puzzle.clues, topology, 2);
      expect(result.count).toBe(1);
      expect(Array.from(result.solutions[0] ?? [])).toEqual(puzzle.loop);
    }
  });

  it('is deterministic', () => {
    expect(make(size, level, 'K7Q2')).toEqual(make(size, level, 'K7Q2'));
    expect(make(size, level, 'K7Q2')).not.toEqual(make(size, level, 'K7Q3'));
  });

  it('generates fast', () => {
    let total = 0;
    let slowest = 0;
    for (const code of CODES.slice(0, 20)) {
      const start = performance.now();
      make(size, level, code);
      const elapsed = performance.now() - start;
      total += elapsed;
      slowest = Math.max(slowest, elapsed);
    }
    expect(total / 20).toBeLessThan(250);
    expect(slowest).toBeLessThan(1000);
  });
});

describe('slitherlink difficulty', () => {
  it('easy puzzles fall to the rules alone', () => {
    for (const code of CODES.slice(0, 10)) {
      const puzzle = make('7x7', 'easy', code);
      expect(solvedByRules(puzzle.clues, topologyOf(7, 7))).toBe(true);
    }
  });

  it('hard puzzles keep fewer clues than easy ones', () => {
    const count = (level: SlitherlinkLevel) =>
      CODES.slice(0, 10).reduce(
        (sum, code) => sum + make('7x7', level, code).clues.filter((c) => c >= 0).length,
        0,
      );
    expect(count('hard')).toBeLessThan(count('easy'));
  });
});

describe('slitherlink definition', () => {
  it('parses settings with defaults', () => {
    expect(slitherlink.parseSettings(undefined)).toEqual({ size: '7x7', level: 'easy' });
    expect(slitherlinkSettingsSchema.parse({ size: 'x', level: 'hard' })).toEqual({
      size: '7x7',
      level: 'hard',
    });
  });

  it('has Swedish and English texts', () => {
    for (const locale of ['sv', 'en'] as const) {
      expect(slitherlink.rules(locale).text).not.toBe('');
    }
    expect(slitherlink.rules('sv').text).not.toBe(slitherlink.rules('en').text);
  });

  it('composes into a valid strip with answers at the bottom and shows the loop in the answers', () => {
    const base = {
      answersLink: null,
      puzzle: slitherlink,
      settings: { size: '8x10', level: 'easy' },
      code: 'K7Q2',
      heading: 'Slitherlink',
      footer: 'x',
      printRules: true,
      deviceLocale: 'en' as const,
      printableWidthDots: 384,
      dotsPerMm: 8,
    };
    const bottom = composePuzzle({ ...base, answers: 'bottom', part: 'puzzle' });
    expect(documentContentSchema.safeParse(bottom.content).success).toBe(true);
    expect(bottom.content.elements.length).toBeLessThanOrEqual(500);
    const separate = composePuzzle({ ...base, answers: 'separate', part: 'answers' });
    expect(documentContentSchema.safeParse(separate.content).success).toBe(true);
    expect(separate.content.elements.some((e) => e.type === 'symbol' && e.name === 'Loop')).toBe(
      true,
    );
  });
});
