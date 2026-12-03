import { describe, expect, it } from 'vitest';
import { documentContentSchema } from '../../document/schema';
import { seedFor } from '../code';
import { composePuzzle } from '../compose';
import { createRandom } from '../random';
import { binary, binarySettingsSchema } from './definition';
import {
  BINARY_LEVELS,
  BINARY_SIZES,
  generateBinary,
  type BinaryLevel,
  type BinarySize,
} from './generate';
import { countSolutions, isValidSolution } from './solver';

const LETTERS = 'ABCDEFGHJKLMNPQRSTUVWXYZ';
const CODES = Array.from({ length: 30 }, (_, i) =>
  [i, i * 3 + 1, i * 7 + 2, i * 5 + 3].map((n) => LETTERS.charAt(n % LETTERS.length)).join(''),
);

function make(size: BinarySize, level: BinaryLevel, code: string) {
  return generateBinary(size, level, createRandom(seedFor('binary', code)));
}

const COMBOS = BINARY_SIZES.flatMap((size) => BINARY_LEVELS.map((level) => [size, level] as const));

describe.each(COMBOS)('binary generator, %i, %s', (size, level) => {
  const puzzles = CODES.map((code) => make(size, level, code));

  it('has a valid solution that is the only one', () => {
    for (const puzzle of puzzles) {
      expect(puzzle.size).toBe(size);
      expect(isValidSolution(puzzle.solution, size)).toBe(true);
      expect(countSolutions(puzzle.givens, size, 2)).toBe(1);
      puzzle.givens.forEach((digit, i) => {
        if (digit !== -1) expect(puzzle.solution[i]).toBe(digit);
      });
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

describe('binary difficulty', () => {
  it('hard puzzles keep fewer digits than easy ones', () => {
    const count = (level: BinaryLevel) =>
      CODES.slice(0, 10).reduce(
        (sum, code) => sum + make(10, level, code).givens.filter((d) => d !== -1).length,
        0,
      );
    expect(count('hard')).toBeLessThan(count('easy'));
  });
});

describe('binary definition', () => {
  it('parses settings with defaults', () => {
    expect(binary.parseSettings(undefined)).toEqual({ size: 8, level: 'easy' });
    expect(binarySettingsSchema.parse({ size: 7, level: 'x' })).toEqual({ size: 8, level: 'easy' });
    expect(binary.parseSettings({ size: 10, level: 'hard' })).toEqual({ size: 10, level: 'hard' });
  });

  it('has Swedish and English texts', () => {
    for (const locale of ['sv', 'en'] as const) {
      expect(binary.printedName(locale)).not.toBe('');
      expect(binary.rules(locale).text).not.toBe('');
    }
    expect(binary.printedName('sv')).not.toBe(binary.printedName('en'));
  });

  it('composes into a valid strip with answers at the bottom', () => {
    const result = composePuzzle({
      puzzle: binary,
      settings: { size: 10, level: 'easy' },
      code: 'K7Q2',
      heading: 'Binary',
      footer: '',
      printRules: true,
      answers: 'bottom',
      deviceLocale: 'sv',
      printableWidthDots: 384,
      dotsPerMm: 8,
      part: 'puzzle',
      answersLink: null,
    });
    expect(documentContentSchema.safeParse(result.content).success).toBe(true);
    expect(result.content.elements.length).toBeLessThanOrEqual(500);
  });
});
