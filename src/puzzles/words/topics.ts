import type { PrintLocale } from '../types';

export const WORD_TOPICS = [
  'mixed',
  'animals',
  'food',
  'nature',
  'body',
  'home',
  'school',
  'sports',
  'vehicles',
  'clothes',
] as const;
export type WordTopic = (typeof WORD_TOPICS)[number];

/** Topic names in both languages; the UI shows the English ones. */
export const TOPIC_NAMES: Record<WordTopic, Record<PrintLocale, string>> = {
  mixed: { sv: 'Blandat', en: 'Mixed' },
  animals: { sv: 'Djur', en: 'Animals' },
  food: { sv: 'Mat', en: 'Food' },
  nature: { sv: 'Väder och natur', en: 'Weather and nature' },
  body: { sv: 'Kroppen', en: 'The body' },
  home: { sv: 'Hemma', en: 'At home' },
  school: { sv: 'Skolan', en: 'School' },
  sports: { sv: 'Sport och spel', en: 'Sports and games' },
  vehicles: { sv: 'Fordon', en: 'Vehicles' },
  clothes: { sv: 'Kläder', en: 'Clothes' },
};

/** Letters of each language's alphabet (used to fill word searches). */
export const ALPHABET: Record<PrintLocale, string> = {
  en: 'ABCDEFGHIJKLMNOPQRSTUVWXYZ',
  sv: 'ABCDEFGHIJKLMNOPQRSTUVWXYZÅÄÖ',
};

/** Own words: lengths accepted and how many are used. */
export const OWN_WORD_MIN = 2;
export const OWN_WORD_MAX = 12;
export const OWN_WORD_LIMIT = 20;
