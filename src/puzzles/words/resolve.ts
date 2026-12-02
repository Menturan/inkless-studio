import { shuffle } from '../random';
import type { Random } from '../types';
import { parseOwnWords } from './own';
import type { WordSourceSettings } from './settings';
import { builtInWords, type WordEntry } from './wordLists';

export interface WordChoice {
  entries: WordEntry[];
  notes: string[];
}

/** Random built-in entries of the chosen topic, `maxLength` letters at most. */
export function pickBuiltIn(
  settings: WordSourceSettings,
  random: Random,
  count: number,
  maxLength: number,
): WordEntry[] {
  const candidates = builtInWords(settings.language, settings.topic).filter(
    (entry) => entry.word.length <= maxLength,
  );
  return shuffle(random, candidates).slice(0, count);
}

/** The "left out" note for rejected own entries (English UI text), or nothing. */
export function leftOutNote(rejected: readonly string[]): string[] {
  if (rejected.length === 0) return [];
  const shown = rejected.slice(0, 4).join(', ');
  const more = rejected.length > 4 ? ` and ${String(rejected.length - 4)} more` : '';
  return [`Left out: ${shown}${more}. Words are letters only, 2 to 12 long, at most 20.`];
}

export const NO_WORDS_NOTE = 'No usable words yet, so built-in words are shown.';

/**
 * The words of a plain word puzzle (word search, word scramble). Own words are used as they are
 * (at most 20); built-in ones are drawn at random. An empty own list falls back to built-in words.
 */
export function choosePlainWords(
  settings: WordSourceSettings,
  random: Random,
  builtInCount: number,
  maxLength: number,
): WordChoice {
  if (settings.words === 'mine') {
    const { words, rejected } = parseOwnWords(settings.ownWords, settings.language);
    if (words.length > 0) {
      return {
        entries: words.map((word) => ({ word, clue: '' })),
        notes: leftOutNote(rejected),
      };
    }
    return {
      entries: pickBuiltIn(settings, random, builtInCount, maxLength),
      notes: [NO_WORDS_NOTE, ...leftOutNote(rejected)],
    };
  }
  return { entries: pickBuiltIn(settings, random, builtInCount, maxLength), notes: [] };
}
