import { z } from '../../lib/zod';
import { toAnyPuzzle } from '../anyPuzzle';
import type { PuzzleDefinition } from '../types';
import { choosePlainWords } from '../words/resolve';
import { WORD_SOURCE_DEFAULTS, wordSourceShape } from '../words/settings';
import { generateWordScramble } from './generate';
import { wordScrambleAnswersBlock, wordScramblePuzzleBlock } from './layout';

const countSchema = z.union([z.literal(6), z.literal(10), z.literal(14)]);

const DEFAULTS = { ...WORD_SOURCE_DEFAULTS, count: 10, hints: true } as const;

export const wordScrambleSettingsSchema = z
  .object({
    ...wordSourceShape,
    /** How many built-in words; own words are all used. */
    count: countSchema.catch(10),
    /** Show each word's clue as a hint (built-in words only). */
    hints: z.boolean().catch(true),
  })
  .catch({ ...DEFAULTS });
export type WordScrambleSettings = z.infer<typeof wordScrambleSettingsSchema>;

export const wordScrambleDefinition: PuzzleDefinition<WordScrambleSettings> = {
  kind: 'word-scramble',
  group: 'kids',
  name: 'Word scramble',
  blurb: 'Unscramble the letters',
  howTo:
    'The letters of each word are mixed up. Work out the word and write it on the blanks, one letter per line.',
  printedName: (locale) => (locale === 'sv' ? 'Bokstavsröra' : 'Word scramble'),
  rules: (locale) => ({
    text:
      locale === 'sv'
        ? 'Bokstäverna i varje ord har blandats. Hitta ordet och skriv det på strecken.'
        : 'The letters of each word are mixed up. Find the word and write it on the lines.',
  }),
  rulesPrintedByDefault: false,
  hasAnswers: true,
  settingsSchema: wordScrambleSettingsSchema,
  defaultSettings: { ...DEFAULTS },
  printLocale: (settings) => settings.language,
  build: (settings, random, context) => {
    const choice = choosePlainWords(settings, random, settings.count, 10);
    const puzzle = generateWordScramble(choice.entries, random);
    const notes = [...choice.notes];
    if (puzzle.skipped.length > 0) {
      notes.push(`Left out (nothing to scramble): ${puzzle.skipped.join(', ')}.`);
    }
    const count = puzzle.words.length;
    return {
      puzzle: wordScramblePuzzleBlock(
        context,
        puzzle,
        settings.hints && settings.words === 'built-in',
      ),
      answers: wordScrambleAnswersBlock(context, puzzle),
      label: context.locale === 'sv' ? `${String(count)} ord` : `${String(count)} words`,
      notes,
    };
  },
};

export const wordScramble = toAnyPuzzle(wordScrambleDefinition);
