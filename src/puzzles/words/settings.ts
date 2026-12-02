import { z } from '../../lib/zod';
import { WORD_TOPICS } from './topics';

export const WORD_SOURCES = ['built-in', 'mine'] as const;

/** The word source settings every word puzzle shares. */
export const wordSourceShape = {
  words: z.enum(WORD_SOURCES).catch('built-in'),
  /** Also the print language. */
  language: z.enum(['sv', 'en']).catch('en'),
  topic: z.enum(WORD_TOPICS).catch('mixed'),
  /** The raw text of the "my words" box. */
  ownWords: z.string().max(4000).catch(''),
};

export const WORD_SOURCE_DEFAULTS = {
  words: 'built-in',
  language: 'en',
  topic: 'mixed',
  ownWords: '',
} as const;

export type WordSourceSettings = z.infer<z.ZodObject<typeof wordSourceShape>>;
