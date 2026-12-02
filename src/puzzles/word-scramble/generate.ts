import { lettersOf } from '../words/letters';
import { shuffle } from '../random';
import type { Random } from '../types';

export const SCRAMBLE_COUNTS = [6, 10, 14] as const;
export type ScrambleCount = (typeof SCRAMBLE_COUNTS)[number];

const ATTEMPTS = 60;

export interface ScrambledWord {
  word: string;
  clue: string;
  /** The letters in a different order, never spelling the word or another word of the list. */
  scrambled: string;
}

export interface WordScramblePuzzle {
  words: ScrambledWord[];
  /** Words that cannot be scrambled (a single repeated letter). */
  skipped: string[];
}

/** Scrambles one word; null when every order spells the same word. */
export function scrambleWord(
  word: string,
  taken: ReadonlySet<string>,
  random: Random,
): string | null {
  const letters = lettersOf(word);
  if (new Set(letters).size < 2) return null;
  let fallback: string | null = null;
  for (let i = 0; i < ATTEMPTS; i++) {
    const candidate = shuffle(random, letters).join('');
    if (candidate === word) continue;
    if (!taken.has(candidate)) return candidate;
    fallback ??= candidate;
  }
  if (fallback !== null) return fallback;
  // Two letters swapped always differs when the word has two different letters.
  const swapped = [...letters];
  const a = letters.findIndex((letter) => letter !== letters[0]);
  const first = swapped[0];
  const other = swapped[a];
  if (first === undefined || other === undefined) return null;
  swapped[0] = other;
  swapped[a] = first;
  return swapped.join('');
}

export function generateWordScramble(
  entries: readonly { word: string; clue: string }[],
  random: Random,
): WordScramblePuzzle {
  const taken = new Set(entries.map((entry) => entry.word));
  const words: ScrambledWord[] = [];
  const skipped: string[] = [];
  for (const entry of entries) {
    const scrambled = scrambleWord(entry.word, taken, random);
    if (scrambled === null) skipped.push(entry.word);
    else words.push({ ...entry, scrambled });
  }
  return { words, skipped };
}
