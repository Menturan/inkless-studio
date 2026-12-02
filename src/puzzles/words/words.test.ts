import { lettersOf } from './letters';
import { describe, expect, it } from 'vitest';
import { parseOwnClued, parseOwnWords } from './own';
import { ALPHABET, TOPIC_NAMES, WORD_TOPICS } from './topics';
import { builtInWords } from './wordLists';

const LOCALES = ['sv', 'en'] as const;
const TOPICS = WORD_TOPICS.filter((topic) => topic !== 'mixed');

describe.each(LOCALES)('built-in word lists, %s', (locale) => {
  it.each(TOPICS)('topic %s has at least 30 valid, unique words', (topic) => {
    const entries = builtInWords(locale, topic);
    expect(entries.length).toBeGreaterThanOrEqual(30);
    const alphabet = new Set(ALPHABET[locale]);
    const seen = new Set<string>();
    for (const { word, clue } of entries) {
      expect(word.length, word).toBeGreaterThanOrEqual(3);
      expect(word.length, word).toBeLessThanOrEqual(10);
      expect(
        lettersOf(word).every((letter) => alphabet.has(letter)),
        word,
      ).toBe(true);
      expect(seen.has(word), `duplicate ${word}`).toBe(false);
      seen.add(word);
      expect(clue.length, word).toBeGreaterThan(0);
      expect(clue.length, `${word}: ${clue}`).toBeLessThanOrEqual(40);
      const tokens = clue.toLocaleUpperCase(locale).split(/[^\p{L}]+/u);
      expect(tokens.includes(word), `clue gives away ${word}`).toBe(false);
    }
  });

  it('mixed draws from every topic without duplicates', () => {
    const mixed = builtInWords(locale, 'mixed');
    expect(new Set(mixed.map((entry) => entry.word)).size).toBe(mixed.length);
    for (const topic of TOPICS) {
      for (const entry of builtInWords(locale, topic)) {
        expect(mixed.some((m) => m.word === entry.word)).toBe(true);
      }
    }
  });
});

describe('topics', () => {
  it('names every topic in both languages', () => {
    for (const topic of WORD_TOPICS) {
      expect(TOPIC_NAMES[topic].en).not.toBe('');
      expect(TOPIC_NAMES[topic].sv).not.toBe('');
    }
  });

  it('has the Swedish letters only in the Swedish alphabet', () => {
    expect(ALPHABET.sv).toContain('Å');
    expect(ALPHABET.sv).toContain('Ö');
    expect(ALPHABET.en).not.toContain('Ä');
    expect(ALPHABET.en).toHaveLength(26);
  });
});

describe('parseOwnWords', () => {
  it('splits on lines and commas, trims and upper-cases with the locale', () => {
    expect(parseOwnWords('sol, måne\n  stjärna ,\n\nmoln', 'sv').words).toEqual([
      'SOL',
      'MÅNE',
      'STJÄRNA',
      'MOLN',
    ]);
  });

  it('upper-cases with the locale rules', () => {
    expect(parseOwnWords('ilk', 'en').words).toEqual(['ILK']);
    expect(parseOwnWords('ilk', 'sv').words).toEqual(['ILK']);
  });

  it('reports words that are not letters only, too short, too long or repeated', () => {
    const result = parseOwnWords('a, ab, ice cream, r2d2, abcdefghijklm, ab, abcdefghijkl', 'en');
    expect(result.words).toEqual(['AB', 'ABCDEFGHIJKL']);
    expect(result.rejected).toEqual(['a', 'ice cream', 'r2d2', 'abcdefghijklm', 'ab']);
  });

  it('keeps at most 20 words and reports the rest', () => {
    const text = Array.from({ length: 25 }, (_, i) => `wor${String.fromCharCode(97 + i)}`).join(
      ',',
    );
    const result = parseOwnWords(text, 'en');
    expect(result.words).toHaveLength(20);
    expect(result.rejected).toHaveLength(5);
  });
});

describe('parseOwnClued', () => {
  it('reads WORD: clue and WORD - clue', () => {
    const result = parseOwnClued('katt: Jagar möss\nhund - Säger vov\nhäst – Kan ridas', 'sv');
    expect(result.entries).toEqual([
      { word: 'KATT', clue: 'Jagar möss' },
      { word: 'HUND', clue: 'Säger vov' },
      { word: 'HÄST', clue: 'Kan ridas' },
    ]);
    expect(result.rejected).toEqual([]);
  });

  it('rejects lines without a clue or with a bad word', () => {
    const result = parseOwnClued('katt\nhund:\n1: number\nice cream: cold\nfox: red animal', 'en');
    expect(result.entries).toEqual([{ word: 'FOX', clue: 'red animal' }]);
    expect(result.rejected).toEqual(['katt', 'hund:', '1: number', 'ice cream: cold']);
  });

  it('keeps colons inside the clue', () => {
    expect(parseOwnClued('sun: star: hot', 'en').entries).toEqual([
      { word: 'SUN', clue: 'star: hot' },
    ]);
  });
});
