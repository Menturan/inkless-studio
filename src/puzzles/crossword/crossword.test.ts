import { describe, expect, it } from 'vitest';
import { documentContentSchema } from '../../document/schema';
import { composePuzzle } from '../compose';
import type { PrintLocale } from '../types';
import { contextFor, randomFor, TEST_CODES } from '../words/testKit';
import { WORD_SOURCE_DEFAULTS } from '../words/settings';
import { crossword, crosswordDefinition, crosswordSettingsSchema } from './definition';
import {
  CROSSWORD_LIMITS,
  CROSSWORD_SIZES,
  generateCrossword,
  type CrosswordPuzzle,
} from './generate';
import { pickBuiltIn } from '../words/resolve';

const MIN_WORDS = { small: 6, medium: 9, large: 12 } as const;

function make(size: (typeof CROSSWORD_SIZES)[number], code: string, language: PrintLocale = 'sv') {
  const limits = CROSSWORD_LIMITS[size];
  const random = randomFor('crossword', code);
  const entries = pickBuiltIn(
    { ...WORD_SOURCE_DEFAULTS, language },
    random,
    limits.words + 8,
    limits.side,
  );
  return generateCrossword(entries, limits.side, limits.words, random);
}

/** Every run of two or more letters read from the grid, as `row,column,direction,word`. */
function runs(puzzle: CrosswordPuzzle): string[] {
  const found: string[] = [];
  const at = (r: number, c: number): string | null =>
    r < 0 || c < 0 || r >= puzzle.rows || c >= puzzle.columns
      ? null
      : (puzzle.cells[r * puzzle.columns + c] ?? null);
  for (let r = 0; r < puzzle.rows; r++) {
    for (let c = 0; c < puzzle.columns; c++) {
      if (at(r, c) === null) continue;
      for (const [dr, dc, direction] of [
        [0, 1, 'across'],
        [1, 0, 'down'],
      ] as const) {
        if (at(r - dr, c - dc) !== null || at(r + dr, c + dc) === null) continue;
        let word = '';
        for (let k = 0; at(r + dr * k, c + dc * k) !== null; k++)
          word += at(r + dr * k, c + dc * k) ?? '';
        found.push(`${String(r)},${String(c)},${direction},${word}`);
      }
    }
  }
  return found.sort();
}

function connected(puzzle: CrosswordPuzzle): boolean {
  const filled = puzzle.cells.map((cell, i) => (cell === null ? -1 : i)).filter((i) => i >= 0);
  const seen = new Set<number>(filled.slice(0, 1));
  const queue = [...seen];
  while (queue.length > 0) {
    const index = queue.pop() ?? 0;
    const r = Math.floor(index / puzzle.columns);
    const c = index % puzzle.columns;
    for (const [nr, nc] of [
      [r - 1, c],
      [r + 1, c],
      [r, c - 1],
      [r, c + 1],
    ] as const) {
      if (nr < 0 || nc < 0 || nr >= puzzle.rows || nc >= puzzle.columns) continue;
      const next = nr * puzzle.columns + nc;
      if (puzzle.cells[next] !== null && !seen.has(next)) {
        seen.add(next);
        queue.push(next);
      }
    }
  }
  return seen.size === filled.length;
}

describe.each(CROSSWORD_SIZES)('crossword generator, size %s', (size) => {
  const limits = CROSSWORD_LIMITS[size];
  const puzzles = TEST_CODES.map((code) => make(size, code));

  it('stays inside the grid and keeps all words connected', () => {
    for (const puzzle of puzzles) {
      expect(puzzle.rows).toBeLessThanOrEqual(limits.side);
      expect(puzzle.columns).toBeLessThanOrEqual(limits.side);
      expect(connected(puzzle)).toBe(true);
    }
  });

  it('places a sensible number of words', () => {
    for (const puzzle of puzzles) {
      expect(puzzle.words.length).toBeGreaterThanOrEqual(MIN_WORDS[size]);
      expect(puzzle.words.length).toBeLessThanOrEqual(limits.words);
    }
  });

  it('has exactly the placed words as its letter runs, and no stray adjacency', () => {
    for (const puzzle of puzzles) {
      const placed = puzzle.words
        .map((w) => `${String(w.row)},${String(w.column)},${w.direction},${w.word}`)
        .sort();
      expect(runs(puzzle)).toEqual(placed);
    }
  });

  it('numbers start cells in reading order, sharing a number between across and down', () => {
    for (const puzzle of puzzles) {
      const starts = new Map<number, string>();
      for (const w of puzzle.words) {
        const key = `${String(w.row)},${String(w.column)}`;
        expect(starts.get(w.number) ?? key).toBe(key);
        starts.set(w.number, key);
      }
      const numbers = [...starts.keys()].sort((a, b) => a - b);
      expect(numbers).toEqual(Array.from({ length: numbers.length }, (_, i) => i + 1));
      const order = numbers.map((n) => starts.get(n) ?? '');
      const sorted = [...order].sort((a, b) => {
        const [ar = 0, ac = 0] = a.split(',').map(Number);
        const [br = 0, bc = 0] = b.split(',').map(Number);
        return ar - br || ac - bc;
      });
      expect(order).toEqual(sorted);
    }
  });

  it('is deterministic', () => {
    expect(make(size, 'K7Q2')).toEqual(make(size, 'K7Q2'));
    expect(make(size, 'K7Q2')).not.toEqual(make(size, 'K7Q3'));
  });

  it('generates fast', () => {
    let total = 0;
    let slowest = 0;
    for (const code of TEST_CODES.slice(0, 20)) {
      const start = performance.now();
      make(size, code, 'en');
      const elapsed = performance.now() - start;
      total += elapsed;
      slowest = Math.max(slowest, elapsed);
    }
    expect(total / 20).toBeLessThan(250);
    expect(slowest).toBeLessThan(1000);
  });
});

describe('crossword definition', () => {
  const base = crosswordDefinition.defaultSettings;

  it('parses missing or broken settings to the defaults', () => {
    expect(crossword.parseSettings(undefined)).toEqual(base);
    expect(crosswordSettingsSchema.parse({ size: 'huge', words: 7 })).toEqual(base);
    expect(base.language).toBe('en');
  });

  it('prints in the words language', () => {
    expect(crossword.printLocale({ ...base, language: 'sv' }, 'en')).toBe('sv');
    expect(crossword.printLocale({ ...base, language: 'en' }, 'sv')).toBe('en');
  });

  it('has Swedish and English printed texts', () => {
    expect(crossword.printedName('sv')).toBe('Korsord');
    expect(crossword.printedName('en')).toBe('Crossword');
    expect(crossword.rules('sv').text).not.toBe(crossword.rules('en').text);
    expect(crossword.rules('en').text.length).toBeGreaterThan(10);
  });

  it('prints the clue headings in the words language, under the grid', () => {
    for (const [language, across, down] of [
      ['sv', 'Vågrätt', 'Lodrätt'],
      ['en', 'Across', 'Down'],
    ] as const) {
      const build = crosswordDefinition.build(
        { ...base, language },
        randomFor('crossword', 'K7Q2'),
        contextFor(language),
      );
      const texts = build.puzzle.elements.flatMap((e) => (e.type === 'text' ? [e.text] : []));
      expect(texts).toContain(across);
      expect(texts).toContain(down);
      const gridBottom = Math.max(
        ...build.puzzle.elements.flatMap((e) => (e.type === 'shape' ? [e.y + e.height] : [])),
      );
      const heading = build.puzzle.elements.find((e) => e.type === 'text' && e.text === across);
      expect((heading?.y ?? 0) >= gridBottom).toBe(true);
    }
  });

  it('draws numbers in the puzzle and letters only in the answers', () => {
    const build = crosswordDefinition.build(base, randomFor('crossword', 'K7Q2'), contextFor('en'));
    const letters = (elements: typeof build.puzzle.elements) =>
      elements.filter((e) => e.type === 'text' && e.name === 'Cell').length;
    expect(letters(build.puzzle.elements)).toBe(0);
    expect(build.puzzle.elements.some((e) => e.type === 'text' && e.name === 'Clue number')).toBe(
      true,
    );
    expect(letters(build.answers?.elements ?? [])).toBeGreaterThan(20);
  });

  it('uses own words with clues and notes lines it rejects', () => {
    const own = [
      'sol: Lyser på dagen',
      'måne - Lyser på natten',
      'molnet',
      'stjärna: Blinkar',
      'regn: Droppar',
      'snö: Vit och kall',
    ].join('\n');
    const build = crosswordDefinition.build(
      { ...base, language: 'sv', words: 'mine', ownWords: own },
      randomFor('crossword', 'K7Q2'),
      contextFor('sv'),
    );
    expect(build.notes.some((n) => n.includes('molnet'))).toBe(true);
    const texts = build.puzzle.elements.flatMap((e) => (e.type === 'text' ? [e.text] : []));
    expect(texts.join('\n')).toContain('Lyser på natten');
    expect(texts.join('\n')).not.toContain('molnet');
  });

  it('notes words that do not fit', () => {
    const own = 'aaaa: one\nbbbb: two\ncccc: three\nabcdefghijkl: too long for small';
    const build = crosswordDefinition.build(
      { ...base, words: 'mine', ownWords: own, size: 'small' },
      randomFor('crossword', 'K7Q2'),
      contextFor('en'),
    );
    expect(build.notes.some((n) => n.includes('of 4 words fit'))).toBe(true);
  });

  it('falls back to built-in words when there are no usable own lines', () => {
    const build = crosswordDefinition.build(
      { ...base, words: 'mine', ownWords: 'nothing here' },
      randomFor('crossword', 'K7Q2'),
      contextFor('en'),
    );
    expect(build.puzzle.elements.length).toBeGreaterThan(10);
    expect(build.notes.length).toBeGreaterThan(0);
  });

  it('composes a valid strip of at most 500 elements at the largest size', () => {
    for (const language of ['sv', 'en'] as const) {
      for (const code of TEST_CODES.slice(0, 10)) {
        const result = composePuzzle({
          puzzle: crossword,
          settings: { ...base, language, size: 'large' },
          code,
          heading: 'Crossword',
          footer: 'Good luck',
          printRules: true,
          answers: 'bottom',
          deviceLocale: 'en',
          printableWidthDots: 384,
          dotsPerMm: 8,
          part: 'puzzle',
          answersLink: null,
        });
        expect(documentContentSchema.safeParse(result.content).success).toBe(true);
        expect(result.content.elements.length).toBeLessThanOrEqual(500);
      }
    }
  });
});
