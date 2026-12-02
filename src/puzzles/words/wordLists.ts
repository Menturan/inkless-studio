import type { PrintLocale } from '../types';
import { EN_WORD_DATA } from './en';
import { SV_WORD_DATA } from './sv';
import { WORD_TOPICS, type WordTopic } from './topics';

export interface WordEntry {
  /** Upper case. */
  word: string;
  clue: string;
}

const DATA: Record<PrintLocale, Record<Exclude<WordTopic, 'mixed'>, string>> = {
  sv: SV_WORD_DATA,
  en: EN_WORD_DATA,
};

function parseData(locale: PrintLocale, text: string): WordEntry[] {
  const entries: WordEntry[] = [];
  for (const line of text.split('\n')) {
    const [word, clue] = line.split('|');
    if (word === undefined || clue === undefined || word.trim() === '') continue;
    entries.push({ word: word.trim().toLocaleUpperCase(locale), clue: clue.trim() });
  }
  return entries;
}

const cache = new Map<string, readonly WordEntry[]>();

/** The built-in words of a topic ("mixed" draws from every topic, without duplicates). */
export function builtInWords(locale: PrintLocale, topic: WordTopic): readonly WordEntry[] {
  const key = `${locale}:${topic}`;
  const cached = cache.get(key);
  if (cached !== undefined) return cached;
  let entries: WordEntry[];
  if (topic === 'mixed') {
    const seen = new Set<string>();
    entries = [];
    for (const other of WORD_TOPICS) {
      if (other === 'mixed') continue;
      for (const entry of builtInWords(locale, other)) {
        if (seen.has(entry.word)) continue;
        seen.add(entry.word);
        entries.push(entry);
      }
    }
  } else {
    entries = parseData(locale, DATA[locale][topic]);
  }
  cache.set(key, entries);
  return entries;
}
