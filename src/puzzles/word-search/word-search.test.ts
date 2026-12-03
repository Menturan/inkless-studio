import { describe, expect, it } from 'vitest';
import { documentContentSchema } from '../../document/schema';
import { composePuzzle } from '../compose';
import type { PrintLocale } from '../types';
import { choosePlainWords } from '../words/resolve';
import { WORD_SOURCE_DEFAULTS } from '../words/settings';
import { ALPHABET } from '../words/topics';
import { contextFor, randomFor, TEST_CODES } from '../words/testKit';
import { wordSearch, wordSearchDefinition, wordSearchSettingsSchema } from './definition';
import {
  BUILT_IN_WORD_COUNT,
  WORD_SEARCH_SIZES,
  generateWordSearch,
  type WordSearchPuzzle,
} from './generate';

function make(size: 8 | 10 | 12, code: string, language: PrintLocale = 'sv'): WordSearchPuzzle {
  const random = randomFor('word-search', code);
  const choice = choosePlainWords(
    { ...WORD_SOURCE_DEFAULTS, language },
    random,
    BUILT_IN_WORD_COUNT[size],
    size,
  );
  return generateWordSearch(
    choice.entries.map((e) => e.word),
    size,
    language,
    random,
  );
}

const STEPS = [
  [0, 1],
  [1, 0],
  [1, 1],
  [-1, 1],
] as const;

describe.each(WORD_SEARCH_SIZES)('word search generator, size %i', (size) => {
  const puzzles = TEST_CODES.map((code) => make(size, code));

  it('hides every built-in word on a straight line in one of the four directions', () => {
    for (const puzzle of puzzles) {
      expect(puzzle.skipped).toEqual([]);
      expect(puzzle.placed).toHaveLength(BUILT_IN_WORD_COUNT[size]);
      for (const placed of puzzle.placed) {
        expect(placed.cells.map((i) => puzzle.letters[i]).join('')).toBe(placed.word);
        const [first = 0, second = 0] = placed.cells;
        const step = [
          Math.floor(second / size) - Math.floor(first / size),
          (second % size) - (first % size),
        ];
        expect(STEPS.some(([dr, dc]) => dr === step[0] && dc === step[1])).toBe(true);
        placed.cells.forEach((cell, k) => {
          const dr = step[0] ?? 0;
          const dc = step[1] ?? 0;
          expect(cell).toBe((Math.floor(first / size) + dr * k) * size + (first % size) + dc * k);
        });
      }
    }
  });

  it('fills the grid from the language alphabet', () => {
    for (const language of ['sv', 'en'] as const) {
      const puzzle = make(size, 'K7Q2', language);
      expect(puzzle.letters).toHaveLength(size * size);
      for (const letter of puzzle.letters) expect(ALPHABET[language]).toContain(letter);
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

describe('word search definition', () => {
  const base = wordSearchDefinition.defaultSettings;

  it('parses missing or broken settings to the defaults', () => {
    expect(wordSearch.parseSettings(undefined)).toEqual(base);
    expect(wordSearchSettingsSchema.parse({ size: 9, topic: 'cheese' })).toEqual(base);
    expect(base).toMatchObject({ words: 'built-in', language: 'en', topic: 'mixed', size: 10 });
  });

  it('prints in the words language and has both languages of text', () => {
    expect(wordSearch.printLocale({ ...base, language: 'sv' }, 'en')).toBe('sv');
    expect(wordSearch.printedName('sv')).not.toBe(wordSearch.printedName('en'));
    expect(wordSearch.rules('sv').text).not.toBe(wordSearch.rules('en').text);
  });

  it('prints the word list under the grid', () => {
    const build = wordSearchDefinition.build(
      base,
      randomFor('word-search', 'K7Q2'),
      contextFor('en'),
    );
    const list = build.puzzle.elements.filter((e) => e.type === 'text' && e.name === 'Word list');
    const printed = list.flatMap((e) => (e.type === 'text' ? e.text.split('\n') : []));
    expect(printed).toHaveLength(10);
    const border = build.puzzle.elements.find(
      (e) => e.type === 'shape' && e.name === 'Grid border',
    );
    expect(
      list.every((e) => e.y > (border?.y ?? 0) + (border?.type === 'shape' ? border.height : 0)),
    ).toBe(true);
  });

  it('draws the answers as black cells with white letters on exactly the placed letters', () => {
    const random = randomFor('word-search', 'K7Q2');
    const context = contextFor('en');
    const build = wordSearchDefinition.build(base, random, context);
    const marked =
      build.answers?.elements.filter((e) => e.type === 'shape' && e.name === 'Marked cell') ?? [];
    const whites =
      build.answers?.elements.filter((e) => e.type === 'text' && e.fill === 'white') ?? [];
    expect(marked.length).toBeGreaterThan(30);
    expect(whites).toHaveLength(marked.length);
    expect(marked.every((e) => e.type === 'shape' && e.fill === 'black')).toBe(true);
  });

  it('notes words that do not fit', () => {
    const own = 'abcdefghijkl, one, two, three, four, five, six, seven';
    const build = wordSearchDefinition.build(
      { ...base, words: 'mine', ownWords: own, size: 8 },
      randomFor('word-search', 'K7Q2'),
      contextFor('en'),
    );
    expect(build.notes).toContain('7 of 8 words fit. Pick a bigger grid or fewer words.');
  });

  it('reports own words that are left out and falls back to built-in when empty', () => {
    const left = wordSearchDefinition.build(
      { ...base, words: 'mine', ownWords: 'cat, dog, ice cream', size: 8 },
      randomFor('word-search', 'K7Q2'),
      contextFor('en'),
    );
    expect(left.notes.some((n) => n.includes('ice cream'))).toBe(true);
    const empty = wordSearchDefinition.build(
      { ...base, words: 'mine', ownWords: '' },
      randomFor('word-search', 'K7Q2'),
      contextFor('en'),
    );
    expect(empty.notes.length).toBe(1);
    expect(empty.puzzle.elements.length).toBeGreaterThan(50);
  });

  it('composes a valid strip of at most 500 elements, even with all cells marked', () => {
    const crowded = Array.from(
      { length: 20 },
      (_, i) => `${'abcdefghijkl'.slice(i % 3)}${'xyz'[i % 3] ?? 'x'}`,
    ).join(',');
    for (const settings of [
      { ...base, size: 12 as const, language: 'sv' as const },
      {
        ...base,
        size: 12 as const,
        words: 'mine' as const,
        ownWords: 'abcdefghijkl, lkjihgfedcba, aaaaaaaaaaab, bbbbbbbbbbbc, ' + crowded,
      },
    ]) {
      for (const code of TEST_CODES.slice(0, 10)) {
        const result = composePuzzle({
          puzzle: wordSearch,
          settings,
          code,
          heading: 'Word search',
          footer: 'Footer',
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

describe('word list columns', () => {
  it('never lets a word wrap inside its column', async () => {
    const { listColumns, listWordWidth } = await import('./layout');
    for (let longest = 3; longest <= 12; longest++) {
      for (const count of [3, 8, 14]) {
        const columns = listColumns(352, longest, count);
        expect(listWordWidth(longest)).toBeLessThanOrEqual(Math.floor(352 / columns) - 6);
      }
    }
    expect(listColumns(352, 12, 14)).toBe(1);
    expect(listColumns(352, 7, 14)).toBe(3);
  });

  it('prints a long own word on one line', () => {
    const build = wordSearchDefinition.build(
      {
        ...wordSearchDefinition.defaultSettings,
        size: 12,
        words: 'mine',
        ownWords: 'abcdefghijkl, cat, dog, sun, bee, owl, fox',
      },
      randomFor('word-search', 'K7Q2'),
      contextFor('en'),
    );
    const lists = build.puzzle.elements.filter((e) => e.type === 'text' && e.name === 'Word list');
    expect(lists).toHaveLength(1);
  });
});
