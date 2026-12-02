import { lettersOf } from '../words/letters';
import { ALPHABET } from '../words/topics';
import { randomInt, shuffle } from '../random';
import type { PrintLocale, Random } from '../types';

export const WORD_SEARCH_SIZES = [8, 10, 12] as const;
export type WordSearchSize = (typeof WORD_SEARCH_SIZES)[number];

/** Built-in words that suit each grid size. */
export const BUILT_IN_WORD_COUNT: Record<WordSearchSize, number> = { 8: 8, 10: 10, 12: 14 };

/** Right, down, diagonal down-right, diagonal up-right as (row step, column step). */
const DIRECTIONS: readonly (readonly [number, number])[] = [
  [0, 1],
  [1, 0],
  [1, 1],
  [-1, 1],
];

const ATTEMPTS = 40;

export interface PlacedWord {
  word: string;
  /** Grid indices (row × size + column) of its letters, in reading order. */
  cells: number[];
}

export interface WordSearchPuzzle {
  size: number;
  /** One letter per cell, row by row. */
  letters: string[];
  placed: PlacedWord[];
  /** Words that did not fit. */
  skipped: string[];
}

interface Attempt {
  cells: (string | null)[];
  placed: PlacedWord[];
  skipped: string[];
}

function tryPlace(
  cells: (string | null)[],
  size: number,
  word: string,
  random: Random,
): number[] | null {
  const letters = lettersOf(word);
  const options: number[][] = [];
  for (const [dr, dc] of DIRECTIONS) {
    for (let row = 0; row < size; row++) {
      for (let column = 0; column < size; column++) {
        const endRow = row + dr * (letters.length - 1);
        const endColumn = column + dc * (letters.length - 1);
        if (endRow < 0 || endRow >= size || endColumn >= size) continue;
        const path: number[] = [];
        let ok = true;
        for (let i = 0; i < letters.length && ok; i++) {
          const index = (row + dr * i) * size + column + dc * i;
          const existing = cells[index];
          if (existing !== null && existing !== letters[i]) ok = false;
          path.push(index);
        }
        if (ok) options.push(path);
      }
    }
  }
  if (options.length === 0) return null;
  // Prefer crossing an earlier word now and then, so grids pack tighter.
  const crossing = options.filter((path) => path.some((index) => cells[index] !== null));
  const pool = crossing.length > 0 && random() < 0.4 ? crossing : options;
  return pool[randomInt(random, 0, pool.length - 1)] ?? null;
}

function attempt(words: readonly string[], size: number, random: Random): Attempt {
  const cells = new Array<string | null>(size * size).fill(null);
  const placed: PlacedWord[] = [];
  const skipped: string[] = [];
  const order = shuffle(random, words).sort((a, b) => b.length - a.length);
  for (const word of order) {
    const path = lettersOf(word).length <= size ? tryPlace(cells, size, word, random) : null;
    if (path === null) {
      skipped.push(word);
      continue;
    }
    lettersOf(word).forEach((letter, i) => {
      const index = path[i];
      if (index !== undefined) cells[index] = letter;
    });
    placed.push({ word, cells: path });
  }
  return { cells, placed, skipped };
}

/** Hides the words in a grid (as many as fit, best of several tries) and fills the rest with letters. */
export function generateWordSearch(
  words: readonly string[],
  size: number,
  locale: PrintLocale,
  random: Random,
): WordSearchPuzzle {
  let best: Attempt | null = null;
  for (let i = 0; i < ATTEMPTS; i++) {
    const next = attempt(words, size, random);
    if (best === null || next.placed.length > best.placed.length) best = next;
    if (best.skipped.length === 0) break;
  }
  const chosen = best ?? attempt(words, size, random);
  const alphabet = lettersOf(ALPHABET[locale]);
  const letters = chosen.cells.map(
    (cell) => cell ?? alphabet[randomInt(random, 0, alphabet.length - 1)] ?? 'A',
  );
  return { size, letters, placed: chosen.placed, skipped: chosen.skipped };
}
