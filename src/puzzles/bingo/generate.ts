import { shuffle } from '../random';
import type { Random } from '../types';

export const BINGO_LETTERS = ['B', 'I', 'N', 'G', 'O'] as const;
/** Classic 75-ball ranges per column. */
export const BINGO_RANGES: readonly (readonly [number, number])[] = [
  [1, 15],
  [16, 30],
  [31, 45],
  [46, 60],
  [61, 75],
];
export const MIN_WORDS = 24;
export const MAX_WORD_LENGTH = 14;
export const MAX_CARDS = 12;

/** 25 cells in row order; `null` is the free centre. */
export type BingoCard = readonly (string | null)[];

export interface ParsedWords {
  words: string[];
  /** Some words were cut to {@link MAX_WORD_LENGTH} letters. */
  shortened: boolean;
}

/** Words from a textarea: one per line or separated by commas, no duplicates (case-insensitive). */
export function parseWords(text: string): ParsedWords {
  const seen = new Set<string>();
  const words: string[] = [];
  let shortened = false;
  for (const part of text.split(/[\n,;]+/u)) {
    let word = part.replaceAll(/\s+/gu, ' ').trim();
    if (word === '') continue;
    if (word.length > MAX_WORD_LENGTH) {
      word = word.slice(0, MAX_WORD_LENGTH).trim();
      shortened = true;
    }
    const key = word.toLocaleLowerCase();
    if (seen.has(key)) continue;
    seen.add(key);
    words.push(word);
  }
  return { words, shortened };
}

const CENTRE = 12;

function numberCard(random: Random): BingoCard {
  const cells: (string | null)[] = new Array<string | null>(25).fill(null);
  BINGO_RANGES.forEach(([low, high], column) => {
    const numbers = shuffle(
      random,
      Array.from({ length: high - low + 1 }, (_, i) => low + i),
    );
    let next = 0;
    for (let row = 0; row < 5; row++) {
      const index = row * 5 + column;
      if (index === CENTRE) continue;
      cells[index] = String(numbers[next]);
      next += 1;
    }
  });
  return cells;
}

function wordCard(words: readonly string[], random: Random): BingoCard {
  const chosen = shuffle(random, words).slice(0, 24);
  const cells: (string | null)[] = [];
  let next = 0;
  for (let index = 0; index < 25; index++) {
    if (index === CENTRE) cells.push(null);
    else {
      cells.push(chosen[next] ?? '');
      next += 1;
    }
  }
  return cells;
}

export interface BingoSheet {
  cards: BingoCard[];
  /** Everything that can be called, in random order. */
  callList: string[];
}

/** `count` different cards plus the call list; `words` null makes classic number cards. */
export function generateBingo(
  words: readonly string[] | null,
  count: number,
  random: Random,
): BingoSheet {
  const cards: BingoCard[] = [];
  const seen = new Set<string>();
  while (cards.length < count) {
    let card = words === null ? numberCard(random) : wordCard(words, random);
    // A repeat is astronomically unlikely, but "every card different" is a promise.
    for (let attempt = 0; attempt < 50 && seen.has(card.join('|')); attempt++) {
      card = words === null ? numberCard(random) : wordCard(words, random);
    }
    seen.add(card.join('|'));
    cards.push(card);
  }
  const callList =
    words === null
      ? shuffle(
          random,
          Array.from({ length: 75 }, (_, i) => String(i + 1)),
        )
      : shuffle(random, words);
  return { cards, callList };
}
