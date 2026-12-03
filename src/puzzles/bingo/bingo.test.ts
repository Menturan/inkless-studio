import { describe, expect, it } from 'vitest';
import { documentContentSchema } from '../../document/schema';
import type { TextElement } from '../../document/schema';
import { seedFor } from '../code';
import { composePuzzle } from '../compose';
import { horizontalExtent } from '../layoutKit';
import { createRandom } from '../random';
import type { LayoutContext, PrintLocale } from '../types';
import { bingo, bingoDefinition, bingoSettingsSchema } from './definition';
import { BINGO_RANGES, MIN_WORDS, generateBingo, parseWords } from './generate';
import { fitWord } from './layout';

const LETTERS = 'ABCDEFGHJKLMNPQRSTUVWXYZ';
const CODES = Array.from({ length: 20 }, (_, i) =>
  [i, i * 3 + 1, i * 7 + 2, i * 5 + 3].map((n) => LETTERS.charAt(n % LETTERS.length)).join(''),
);
const WORDS = Array.from({ length: 40 }, (_, i) => `ord${String(i)}`);

function context(locale: PrintLocale = 'en'): LayoutContext {
  let next = 0;
  return { width: 352, dotsPerMm: 8, locale, newId: () => `e${String(next++)}` };
}

function sheet(words: string[] | null, cards: number, code: string) {
  return generateBingo(words, cards, createRandom(seedFor('bingo', code)));
}

describe('bingo cards', () => {
  it('follow the classic 75-ball columns with a free centre', () => {
    for (const code of CODES) {
      for (const card of sheet(null, 12, code).cards) {
        expect(card).toHaveLength(25);
        expect(card[12]).toBeNull();
        BINGO_RANGES.forEach(([low, high], column) => {
          const values = [0, 1, 2, 3, 4]
            .map((row) => card[row * 5 + column])
            .filter((v): v is string => v !== null && v !== undefined)
            .map(Number);
          expect(values).toHaveLength(column === 2 ? 4 : 5);
          expect(new Set(values).size).toBe(values.length);
          for (const value of values) {
            expect(value).toBeGreaterThanOrEqual(low);
            expect(value).toBeLessThanOrEqual(high);
          }
        });
      }
    }
  });

  it('are all different, for numbers and for words', () => {
    for (const words of [null, WORDS]) {
      const { cards } = sheet(words, 12, 'K7Q2');
      expect(new Set(cards.map((card) => card.join('|'))).size).toBe(12);
    }
  });

  it('use 24 different words from the list', () => {
    const { cards, callList } = sheet(WORDS, 3, 'K7Q2');
    for (const card of cards) {
      const used = card.filter((cell): cell is string => cell !== null);
      expect(used).toHaveLength(24);
      expect(new Set(used).size).toBe(24);
      for (const word of used) expect(WORDS).toContain(word);
    }
    expect([...callList].sort()).toEqual([...WORDS].sort());
  });

  it('call list holds every number 1-75 once', () => {
    const { callList } = sheet(null, 1, 'K7Q2');
    expect([...callList].map(Number).sort((a, b) => a - b)).toEqual(
      Array.from({ length: 75 }, (_, i) => i + 1),
    );
  });

  it('are deterministic and vary with the code', () => {
    expect(sheet(null, 4, 'K7Q2')).toEqual(sheet(null, 4, 'K7Q2'));
    expect(sheet(null, 4, 'K7Q2')).not.toEqual(sheet(null, 4, 'K7Q3'));
  });
});

describe('parseWords', () => {
  it('splits on lines and commas, trims and drops duplicates ignoring case', () => {
    expect(parseWords('Katt, hund\n  katt ,\nbil;  ').words).toEqual(['Katt', 'hund', 'bil']);
  });

  it('shortens very long words', () => {
    const parsed = parseWords('a'.repeat(30));
    expect(parsed.words[0]).toHaveLength(14);
    expect(parsed.shortened).toBe(true);
  });
});

describe('fitWord', () => {
  it('fits every word into a cell, splitting long ones over two lines', () => {
    const inner = 63;
    const samples = [
      'ko',
      'katt',
      'elefant',
      'krokodil',
      'igelkott',
      'fladdermus',
      'a'.repeat(14),
      'ice cream cone',
    ];
    for (const word of samples) {
      const fit = fitWord(word, inner);
      expect(fit.fontSize).toBeGreaterThanOrEqual(12);
      expect(fit.fontSize).toBeLessThanOrEqual(22);
      const longest = Math.max(...fit.text.split('\n').map((line) => line.length));
      expect(fit.lines).toBe(fit.text.split('\n').length);
      expect(longest * fit.fontSize * 0.6).toBeLessThanOrEqual(inner + 8);
    }
    expect(fitWord('ko', inner).lines).toBe(1);
    expect(fitWord('fladdermus', inner).lines).toBe(2);
  });
});

describe('bingo kind', () => {
  function build(settings: unknown, code = 'K7Q2', locale: PrintLocale = 'en') {
    return bingo.build(settings, createRandom(seedFor('bingo', code)), context(locale));
  }

  it('has no answers and draws a tear line between cards and before the call list', () => {
    const built = build({ cards: 3, callList: true });
    expect(built.answers).toBeNull();
    expect(bingoDefinition.hasAnswers).toBe(false);
    const tears = built.puzzle.elements.filter((e) => e.type === 'line' && e.dashed);
    expect(tears).toHaveLength(3);
    expect(
      built.puzzle.elements.filter((e) => e.type === 'shape' && e.name === 'Card border'),
    ).toHaveLength(3);
    expect(
      build({ cards: 3, callList: false }).puzzle.elements.filter((e) => e.type === 'line'),
    ).toHaveLength(2);
  });

  it('headers each card with B I N G O and puts a free star in the middle', () => {
    const built = build({ cards: 1, callList: false });
    const letters = built.puzzle.elements
      .filter((e): e is TextElement => e.type === 'text' && e.name === 'Header letter')
      .map((e) => e.text);
    expect(letters).toEqual(['B', 'I', 'N', 'G', 'O']);
    expect(
      built.puzzle.elements.filter((e) => e.type === 'shape' && e.shape === 'star'),
    ).toHaveLength(1);
  });

  it('falls back to numbers with a note when there are fewer than 24 words', () => {
    const built = build({ content: 'words', words: 'a, b, c', cards: 1, callList: false });
    expect(built.notes).toHaveLength(1);
    expect(built.notes[0]).toContain(String(MIN_WORDS));
    const texts = built.puzzle.elements.filter(
      (e) => e.type === 'text' && e.name === 'Bingo number',
    );
    expect(texts).toHaveLength(24);
  });

  it('uses the words when there are enough', () => {
    const built = build({ content: 'words', words: WORDS.join('\n'), cards: 1, callList: true });
    expect(built.notes).toEqual([]);
    expect(
      built.puzzle.elements.filter((e) => e.type === 'text' && e.name === 'Bingo word'),
    ).toHaveLength(24);
  });

  it('keeps every block inside the width', () => {
    for (const content of ['numbers', 'words'] as const) {
      const built = build({ content, words: WORDS.join(','), cards: 12, callList: true });
      const { left, right } = horizontalExtent(built.puzzle);
      expect(left).toBeGreaterThanOrEqual(0);
      expect(right).toBeLessThanOrEqual(352);
    }
  });

  it('parses settings with defaults and limits', () => {
    expect(bingoSettingsSchema.parse(undefined)).toEqual({
      content: 'numbers',
      words: '',
      cards: 4,
      callList: true,
    });
    expect(bingoSettingsSchema.parse({ cards: 99 }).cards).toBe(4);
  });

  it('builds fast', () => {
    for (const content of ['numbers', 'words'] as const) {
      let total = 0;
      let slowest = 0;
      for (const code of CODES) {
        const start = performance.now();
        build({ content, words: WORDS.join(','), cards: 12, callList: true }, code);
        const elapsed = performance.now() - start;
        total += elapsed;
        slowest = Math.max(slowest, elapsed);
      }
      expect(total / CODES.length).toBeLessThan(250);
      expect(slowest).toBeLessThan(1000);
    }
  });

  it('composes 12 cards with the call list into a valid strip of at most 500 elements', () => {
    for (const content of ['numbers', 'words'] as const) {
      const result = composePuzzle({
        puzzle: bingo,
        settings: { content, words: WORDS.join(','), cards: 12, callList: true },
        code: 'K7Q2',
        heading: 'Bingo',
        footer: 'Good luck',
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
    }
  });

  it('has Swedish and English printed texts', () => {
    for (const locale of ['sv', 'en'] as const) {
      expect(bingoDefinition.printedName(locale)).not.toBe('');
      expect(bingoDefinition.rules(locale).text).not.toBe('');
    }
    expect(build({ cards: 2 }, 'K7Q2', 'sv').label).toBe('2 kort');
    expect(build({ cards: 1 }, 'K7Q2', 'en').label).toBe('1 card');
  });
});
