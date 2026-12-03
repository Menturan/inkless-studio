import { describe, expect, it } from 'vitest';
import { documentContentSchema } from '../../document/schema';
import type { DocElement, TextElement } from '../../document/schema';
import { seedFor } from '../code';
import { composePuzzle } from '../compose';
import { horizontalExtent } from '../layoutKit';
import { createRandom } from '../random';
import { PathData } from '../tic-tac-toe/pathSymbol';
import type { LayoutContext, PrintLocale } from '../types';
import { secretCode, secretCodeDefinition, secretCodeSettingsSchema } from './definition';
import { MORSE, SHAPE_GLYPH_COUNT, addShapeGlyph } from './glyphs';
import { SYMBOL_SETS, createCipher } from './layout';
import { alphabetFor, plainMessage, tokenizeMessage } from './text';

const LETTERS = 'ABCDEFGHJKLMNPQRSTUVWXYZ';
const CODES = Array.from({ length: 20 }, (_, i) =>
  [i, i * 3 + 1, i * 7 + 2, i * 5 + 3].map((n) => LETTERS.charAt(n % LETTERS.length)).join(''),
);

function context(locale: PrintLocale = 'en'): LayoutContext {
  let next = 0;
  return { width: 352, dotsPerMm: 8, locale, newId: () => `e${String(next++)}` };
}

function build(settings: unknown, code: string, locale: PrintLocale = 'en') {
  return secretCode.build(settings, createRandom(seedFor('secret-code', code)), context(locale));
}

function textsNamed(elements: readonly DocElement[], name: string): TextElement[] {
  return elements.filter((e): e is TextElement => e.type === 'text' && e.name === name);
}

describe('message text', () => {
  it('keeps ÅÄÖ in Swedish and folds them in English', () => {
    expect(plainMessage(tokenizeMessage('vi ses vid trädet', 'sv'))).toBe('VI SES VID TRÄDET');
    expect(plainMessage(tokenizeMessage('Åsa är här', 'en'))).toBe('ASA AR HAR');
    expect(plainMessage(tokenizeMessage('café', 'sv'))).toBe('CAFE');
  });

  it('treats punctuation and digits as plain characters inside words', () => {
    const words = tokenizeMessage('Hi, 2 you!', 'en');
    expect(words).toHaveLength(3);
    expect(words[0]?.map((t) => t.kind)).toEqual(['letter', 'letter', 'other']);
    expect(plainMessage(words)).toBe('HI, 2 YOU!');
  });

  it('has an alphabet of 26 letters (29 in Swedish, ending ÅÄÖ)', () => {
    expect(alphabetFor('en')).toHaveLength(26);
    expect(alphabetFor('sv').slice(-3)).toEqual(['Å', 'Ä', 'Ö']);
    expect(alphabetFor('sv')).toHaveLength(29);
  });
});

describe('symbols', () => {
  it('has 30 distinct shape glyphs', () => {
    const seen = new Set<string>();
    for (let index = 0; index < SHAPE_GLYPH_COUNT; index++) {
      const paths = { stroke: new PathData(), fill: new PathData() };
      addShapeGlyph(paths, index, 20, 20, 15);
      seen.add(`${paths.stroke.toString()}|${paths.fill.toString()}`);
    }
    expect(seen.size).toBe(SHAPE_GLYPH_COUNT);
    expect(SHAPE_GLYPH_COUNT).toBeGreaterThanOrEqual(29);
  });

  it('gives every letter of the alphabet its own shape, shuffled by the seed', () => {
    for (const locale of ['sv', 'en'] as const) {
      const a = createCipher('shapes', locale, createRandom(seedFor('secret-code', 'AAAA')));
      expect(new Set(a.glyphs).size).toBe(alphabetFor(locale).length);
      const b = createCipher('shapes', locale, createRandom(seedFor('secret-code', 'BBBB')));
      expect(b.glyphs).not.toEqual(a.glyphs);
    }
  });

  it('has Morse code for every letter, all different', () => {
    const codes = alphabetFor('sv').map((letter) => MORSE[letter]);
    expect(codes.every((code) => code !== undefined && /^[.-]+$/.test(code))).toBe(true);
    expect(new Set(codes).size).toBe(29);
  });
});

describe.each(SYMBOL_SETS)('secret code, %s', (symbols) => {
  it('prints a blank line and a glyph for every letter of the message', () => {
    const built = build({ message: 'Meet me at the tree', symbols }, 'K7Q2');
    const letters = 'MEETMEATTHETREE'.length;
    const outline = built.puzzle.elements.filter(
      (e) => e.type === 'symbol' && (e.name === 'Code outline' || e.name === 'Code glyph'),
    );
    expect(outline.length).toBeGreaterThan(0);
    if (symbols === 'numbers')
      expect(textsNamed(built.puzzle.elements, 'Code number')).toHaveLength(letters);
    expect(built.notes).toEqual([]);
  });

  it('prints the key with every letter of the alphabet (Swedish incl. ÅÄÖ)', () => {
    for (const locale of ['sv', 'en'] as const) {
      const built = build({ message: 'abc', symbols }, 'K7Q2', locale);
      const entries = textsNamed(
        built.puzzle.elements,
        symbols === 'numbers' ? 'Key entry' : 'Key letter',
      ).map((t) => t.text);
      const expected = alphabetFor(locale).map((letter, i) =>
        symbols === 'numbers' ? `${letter}=${String(i + 1)}` : letter,
      );
      expect(entries).toEqual(expected);
      expect(textsNamed(built.puzzle.elements, 'Key heading')[0]?.text).toBe(
        locale === 'sv' ? 'Nyckel' : 'Key',
      );
    }
  });

  it('answers with the message in plain text', () => {
    const built = build({ message: 'Meet me at the tree', symbols }, 'K7Q2');
    expect(textsNamed(built.answers?.elements ?? [], 'Message')[0]?.text).toBe(
      'MEET ME AT THE TREE',
    );
  });

  it('never splits a word across rows when it fits, and stays inside the width', () => {
    for (const locale of ['sv', 'en'] as const) {
      const built = build({ message: '', symbols }, 'K7Q2', locale);
      expect(built.notes).toEqual([]);
      const { left, right } = horizontalExtent(built.puzzle);
      expect(left).toBeGreaterThanOrEqual(0);
      expect(right).toBeLessThanOrEqual(352);
    }
  });

  it('is deterministic and builds fast', () => {
    expect(build({ message: '', symbols }, 'K7Q2')).toEqual(
      build({ message: '', symbols }, 'K7Q2'),
    );
    let total = 0;
    let slowest = 0;
    for (const code of CODES) {
      const start = performance.now();
      build({ message: 'x'.repeat(80), symbols }, code, 'sv');
      const elapsed = performance.now() - start;
      total += elapsed;
      slowest = Math.max(slowest, elapsed);
    }
    expect(total / CODES.length).toBeLessThan(250);
    expect(slowest).toBeLessThan(1000);
  });

  it('composes a worst-case message into a valid strip of at most 500 elements', () => {
    const message = 'ABCDEFGHIJKLMNOPQRSTUVWXYZÅÄÖ ABCDEFGHIJKLMNOPQRSTUVWXYZÅÄÖ'.slice(0, 80);
    for (const part of ['puzzle', 'answers'] as const) {
      const result = composePuzzle({
        puzzle: secretCode,
        settings: { message, symbols },
        code: 'K7Q2',
        heading: 'Secret code',
        footer: 'Good luck',
        printRules: true,
        answers: 'bottom',
        deviceLocale: 'sv',
        printableWidthDots: 384,
        dotsPerMm: 8,
        part,
        answersLink: null,
      });
      expect(documentContentSchema.safeParse(result.content).success).toBe(true);
      expect(result.content.elements.length).toBeLessThanOrEqual(500);
    }
  });
});

describe('secret code settings and texts', () => {
  it('uses a fun sample per language when the message is empty', () => {
    const sv = build({ message: '  ', symbols: 'shapes' }, 'K7Q2', 'sv');
    expect(textsNamed(sv.answers?.elements ?? [], 'Message')[0]?.text).toBe('VI SES VID TRÄDET');
    const en = build({ message: '', symbols: 'shapes' }, 'K7Q2', 'en');
    expect(textsNamed(en.answers?.elements ?? [], 'Message')[0]?.text).toBe('MEET ME AT THE TREE');
  });

  it('cuts the message at 80 characters and falls back to defaults', () => {
    const parsed = secretCodeSettingsSchema.parse({ message: 'a'.repeat(120), symbols: 'shapes' });
    expect(parsed.message).toHaveLength(80);
    expect(secretCodeSettingsSchema.parse(undefined)).toEqual({ message: '', symbols: 'shapes' });
    expect(secretCodeSettingsSchema.parse({ message: 5, symbols: 'mirror' })).toEqual({
      message: '',
      symbols: 'shapes',
    });
  });

  it('notes it when a long word has to be split', () => {
    const built = build(
      { message: 'Supercalifragilisticexpialidocious', symbols: 'morse' },
      'K7Q2',
    );
    expect(built.notes).toHaveLength(1);
  });

  it('has Swedish and English printed texts and prints the rules by default', () => {
    for (const locale of ['sv', 'en'] as const) {
      expect(secretCodeDefinition.printedName(locale)).not.toBe('');
      expect(secretCodeDefinition.rules(locale).text).not.toBe('');
    }
    expect(secretCodeDefinition.rulesPrintedByDefault).toBe(true);
    expect(build({}, 'K7Q2', 'sv').label).toBe('Former');
    expect(build({ symbols: 'numbers' }, 'K7Q2', 'en').label).toBe('Numbers');
  });
});
