import { lettersOf } from './letters';
import type { PrintLocale } from '../types';
import { OWN_WORD_LIMIT, OWN_WORD_MAX, OWN_WORD_MIN } from './topics';
import type { WordEntry } from './wordLists';

export interface ParsedWords {
  words: string[];
  /** Entries that were left out: not letters only, too short or long, a repeat, or over the limit. */
  rejected: string[];
}

export interface ParsedClued {
  entries: WordEntry[];
  /** Lines that were left out: no clue, bad word, a repeat, or over the limit. */
  rejected: string[];
}

const LETTERS_ONLY = /^\p{L}+$/u;

function acceptable(word: string): boolean {
  const length = lettersOf(word).length;
  return LETTERS_ONLY.test(word) && length >= OWN_WORD_MIN && length <= OWN_WORD_MAX;
}

/** Splits on newlines and commas, upper-cases with the locale, keeps letters-only words of 2–12 letters (at most 20). */
export function parseOwnWords(text: string, locale: PrintLocale): ParsedWords {
  const words: string[] = [];
  const rejected: string[] = [];
  for (const part of text.split(/[\n,]+/)) {
    const trimmed = part.trim();
    if (trimmed === '') continue;
    const word = trimmed.toLocaleUpperCase(locale);
    if (!acceptable(word) || words.includes(word) || words.length >= OWN_WORD_LIMIT) {
      rejected.push(trimmed);
    } else {
      words.push(word);
    }
  }
  return { words, rejected };
}

/** One word and clue per line: `WORD: clue` or `WORD - clue` (a spaced hyphen or dash). */
export function parseOwnClued(text: string, locale: PrintLocale): ParsedClued {
  const entries: WordEntry[] = [];
  const rejected: string[] = [];
  for (const line of text.split('\n')) {
    const trimmed = line.trim();
    if (trimmed === '') continue;
    const match = /^(.*?)\s*(?::|\s[-–—]\s)\s*(.*)$/u.exec(trimmed);
    const word = (match?.[1] ?? '').trim().toLocaleUpperCase(locale);
    const clue = (match?.[2] ?? '').trim();
    if (
      clue === '' ||
      !acceptable(word) ||
      entries.some((entry) => entry.word === word) ||
      entries.length >= OWN_WORD_LIMIT
    ) {
      rejected.push(trimmed);
    } else {
      entries.push({ word, clue });
    }
  }
  return { entries, rejected };
}
