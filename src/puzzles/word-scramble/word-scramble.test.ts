import { lettersOf } from '../words/letters';
import { describe, expect, it } from 'vitest';
import { documentContentSchema } from '../../document/schema';
import { composePuzzle } from '../compose';
import { createRandom } from '../random';
import { contextFor, randomFor, TEST_CODES } from '../words/testKit';
import { wordScramble, wordScrambleDefinition, wordScrambleSettingsSchema } from './definition';
import { generateWordScramble, scrambleWord } from './generate';

const base = wordScrambleDefinition.defaultSettings;

function textsNamed(elements: readonly { type: string }[], name: string): string[] {
  return elements.flatMap((e) =>
    e.type === 'text' && 'name' in e && e.name === name && 'text' in e ? [String(e.text)] : [],
  );
}

describe('scrambleWord', () => {
  it('never returns the word itself and keeps its letters', () => {
    for (let i = 0; i < 200; i++) {
      const random = createRandom(i);
      for (const word of ['AB', 'ABC', 'HÄST', 'BALLOONS', 'AAB']) {
        const scrambled = scrambleWord(word, new Set([word]), random);
        expect(scrambled).not.toBeNull();
        expect(scrambled).not.toBe(word);
        expect(lettersOf(scrambled ?? '').sort()).toEqual(lettersOf(word).sort());
      }
    }
  });

  it('cannot scramble a word of one repeated letter', () => {
    expect(scrambleWord('AAA', new Set(['AAA']), createRandom(1))).toBeNull();
  });

  it('avoids spelling another word of the list when it can', () => {
    for (let i = 0; i < 100; i++) {
      const scrambled = scrambleWord('ABC', new Set(['ABC', 'ACB', 'BAC']), createRandom(i));
      expect(['ACB', 'BAC']).not.toContain(scrambled);
    }
  });

  it('leaves out words that cannot be scrambled', () => {
    const result = generateWordScramble(
      [
        { word: 'OOO', clue: '' },
        { word: 'CAT', clue: '' },
      ],
      createRandom(3),
    );
    expect(result.skipped).toEqual(['OOO']);
    expect(result.words).toHaveLength(1);
  });
});

describe('word scramble definition', () => {
  it('parses missing or broken settings to the defaults', () => {
    expect(wordScramble.parseSettings(undefined)).toEqual(base);
    expect(wordScrambleSettingsSchema.parse({ count: 7, hints: 'yes' })).toEqual(base);
    expect(base).toMatchObject({ words: 'built-in', language: 'en', count: 10, hints: true });
  });

  it('has the chosen number of built-in words, each scrambled differently from the word', () => {
    for (const count of [6, 10, 14] as const) {
      for (const code of TEST_CODES.slice(0, 10)) {
        const build = wordScrambleDefinition.build(
          { ...base, count, language: 'sv' },
          randomFor('word-scramble', code),
          contextFor('sv'),
        );
        const scrambled = textsNamed(build.puzzle.elements, 'Scrambled word');
        const answers =
          textsNamed(build.answers?.elements ?? [], 'Answer')
            .join('\n')
            .match(/[^\s.]+$/gm) ?? [];
        expect(scrambled).toHaveLength(count);
        expect(answers).toHaveLength(count);
        scrambled.forEach((s, i) => {
          expect(s).not.toBe(answers[i]);
          expect(lettersOf(s).sort()).toEqual(lettersOf(answers[i] ?? '').sort());
        });
      }
    }
  });

  it('draws one blank per letter and shows hints only when asked', () => {
    const random = () => randomFor('word-scramble', 'K7Q2');
    const withHints = wordScrambleDefinition.build(base, random(), contextFor('en'));
    const without = wordScrambleDefinition.build(
      { ...base, hints: false },
      random(),
      contextFor('en'),
    );
    expect(textsNamed(withHints.puzzle.elements, 'Hint')).toHaveLength(10);
    expect(textsNamed(withHints.puzzle.elements, 'Hint')[0]).toMatch(/^Hint: /);
    expect(textsNamed(without.puzzle.elements, 'Hint')).toHaveLength(0);
    const letters = textsNamed(withHints.puzzle.elements, 'Scrambled word').reduce(
      (n, s) => n + lettersOf(s).length,
      0,
    );
    expect(
      withHints.puzzle.elements.filter((e) => e.type === 'line' && e.name === 'Blank'),
    ).toHaveLength(letters);
  });

  it('uses all own words (at most 20) and has no hints for them', () => {
    const own = 'sol, måne, stjärna, moln, regn';
    const build = wordScrambleDefinition.build(
      { ...base, language: 'sv', words: 'mine', ownWords: own, count: 14 },
      randomFor('word-scramble', 'K7Q2'),
      contextFor('sv'),
    );
    expect(textsNamed(build.puzzle.elements, 'Scrambled word')).toHaveLength(5);
    expect(textsNamed(build.puzzle.elements, 'Hint')).toHaveLength(0);
    expect(build.label).toBe('5 ord');
  });

  it('notes own words that cannot be used', () => {
    const build = wordScrambleDefinition.build(
      { ...base, words: 'mine', ownWords: 'cat, ice cream, ooo' },
      randomFor('word-scramble', 'K7Q2'),
      contextFor('en'),
    );
    expect(build.notes.some((n) => n.includes('ice cream'))).toBe(true);
    expect(build.notes.some((n) => n.includes('OOO'))).toBe(true);
  });

  it('prints in the words language with text in both languages', () => {
    expect(wordScramble.printLocale({ ...base, language: 'sv' }, 'en')).toBe('sv');
    expect(wordScramble.printedName('sv')).not.toBe(wordScramble.printedName('en'));
    expect(wordScramble.rules('sv').text).not.toBe(wordScramble.rules('en').text);
    const sv = wordScrambleDefinition.build(
      { ...base, language: 'sv' },
      randomFor('word-scramble', 'K7Q2'),
      contextFor('sv'),
    );
    expect(textsNamed(sv.puzzle.elements, 'Hint')[0]).toMatch(/^Ledtråd: /);
  });

  it('is deterministic', () => {
    const run = (code: string) =>
      wordScrambleDefinition.build(base, randomFor('word-scramble', code), contextFor('en'));
    expect(run('K7Q2')).toEqual(run('K7Q2'));
    expect(run('K7Q2')).not.toEqual(run('K7Q3'));
  });

  it('generates fast', () => {
    let total = 0;
    let slowest = 0;
    for (const code of TEST_CODES.slice(0, 20)) {
      const start = performance.now();
      wordScrambleDefinition.build(
        { ...base, count: 14 },
        randomFor('word-scramble', code),
        contextFor('en'),
      );
      const elapsed = performance.now() - start;
      total += elapsed;
      slowest = Math.max(slowest, elapsed);
    }
    expect(total / 20).toBeLessThan(250);
    expect(slowest).toBeLessThan(1000);
  });

  it('composes a valid strip of at most 500 elements, also with 20 long own words', () => {
    const long = Array.from(
      { length: 20 },
      (_, i) => `abcdefghijk${String.fromCharCode(97 + i)}`,
    ).join(',');
    for (const settings of [
      { ...base, count: 14 as const },
      { ...base, words: 'mine' as const, ownWords: long },
    ]) {
      for (const code of TEST_CODES.slice(0, 10)) {
        const result = composePuzzle({
          puzzle: wordScramble,
          settings,
          code,
          heading: 'Scramble',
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
