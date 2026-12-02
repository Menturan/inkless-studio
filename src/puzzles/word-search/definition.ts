import { z } from '../../lib/zod';
import { toAnyPuzzle } from '../anyPuzzle';
import { WORD_SOURCE_DEFAULTS, wordSourceShape } from '../words/settings';
import { choosePlainWords } from '../words/resolve';
import type { PuzzleDefinition } from '../types';
import { BUILT_IN_WORD_COUNT, generateWordSearch } from './generate';
import { wordSearchAnswersBlock, wordSearchPuzzleBlock } from './layout';

export const wordSearchSettingsSchema = z
  .object({
    ...wordSourceShape,
    size: z.union([z.literal(8), z.literal(10), z.literal(12)]).catch(10),
  })
  .catch({ ...WORD_SOURCE_DEFAULTS, size: 10 });
export type WordSearchSettings = z.infer<typeof wordSearchSettingsSchema>;

export const wordSearchDefinition: PuzzleDefinition<WordSearchSettings> = {
  kind: 'word-search',
  group: 'classic',
  name: 'Word search',
  blurb: 'Built-in or your own words',
  howTo:
    'Find the listed words hidden in the grid. They run right, down or diagonally. Circle each one and tick it off the list.',
  printedName: (locale) => (locale === 'sv' ? 'Hitta orden' : 'Word search'),
  rules: (locale) => ({
    text:
      locale === 'sv'
        ? 'Hitta orden i listan i bokstavsrutan. De går åt höger, neråt eller snett. Ringa in dem.'
        : 'Find the words from the list in the grid. They run right, down or diagonally. Circle them.',
  }),
  rulesPrintedByDefault: false,
  hasAnswers: true,
  settingsSchema: wordSearchSettingsSchema,
  defaultSettings: { ...WORD_SOURCE_DEFAULTS, size: 10 },
  printLocale: (settings) => settings.language,
  build: (settings, random, context) => {
    const choice = choosePlainWords(
      settings,
      random,
      BUILT_IN_WORD_COUNT[settings.size],
      settings.size,
    );
    const puzzle = generateWordSearch(
      choice.entries.map((entry) => entry.word),
      settings.size,
      settings.language,
      random,
    );
    const notes = [...choice.notes];
    if (puzzle.skipped.length > 0) {
      notes.push(
        `${String(puzzle.placed.length)} of ${String(choice.entries.length)} words fit. Pick a bigger grid or fewer words.`,
      );
    }
    return {
      puzzle: wordSearchPuzzleBlock(context, puzzle),
      answers: wordSearchAnswersBlock(context, puzzle),
      label: `${String(settings.size)} × ${String(settings.size)}`,
      notes,
    };
  },
};

export const wordSearch = toAnyPuzzle(wordSearchDefinition);
