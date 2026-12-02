import { z } from '../../lib/zod';
import { toAnyPuzzle } from '../anyPuzzle';
import type { PrintLocale, PuzzleDefinition } from '../types';
import { parseOwnClued } from '../words/own';
import { pickBuiltIn } from '../words/resolve';
import { WORD_SOURCE_DEFAULTS, wordSourceShape } from '../words/settings';
import { CROSSWORD_LIMITS, CROSSWORD_SIZES, generateCrossword, type ClueWord } from './generate';
import { crosswordAnswersBlock, crosswordPuzzleBlock } from './layout';

const DEFAULTS = { ...WORD_SOURCE_DEFAULTS, size: 'medium' } as const;

export const crosswordSettingsSchema = z
  .object({
    ...wordSourceShape,
    size: z.enum(CROSSWORD_SIZES).catch('medium'),
  })
  .catch({ ...DEFAULTS });
export type CrosswordSettings = z.infer<typeof crosswordSettingsSchema>;

const SIZE_NAMES: Record<PrintLocale, Record<(typeof CROSSWORD_SIZES)[number], string>> = {
  sv: { small: 'Liten', medium: 'Medel', large: 'Stor' },
  en: { small: 'Small', medium: 'Medium', large: 'Large' },
};

/** Extra words offered to the generator so it can skip ones that do not connect. */
const SPARE_WORDS = 8;

export const crosswordDefinition: PuzzleDefinition<CrosswordSettings> = {
  kind: 'crossword',
  group: 'classic',
  name: 'Crossword',
  blurb: 'Numbered clues under the grid',
  howTo:
    'Write each answer in the numbered squares, across or down, using the clues under the grid. Words cross and share letters.',
  printedName: (locale) => (locale === 'sv' ? 'Korsord' : 'Crossword'),
  rules: (locale) => ({
    text:
      locale === 'sv'
        ? 'Skriv svaren i rutorna, vågrätt eller lodrätt. Numren visar vilken ledtråd som hör till.'
        : 'Write the answers in the squares, across or down. The numbers match the clues.',
  }),
  rulesPrintedByDefault: false,
  hasAnswers: true,
  settingsSchema: crosswordSettingsSchema,
  defaultSettings: { ...DEFAULTS },
  printLocale: (settings) => settings.language,
  build: (settings, random, context) => {
    const limits = CROSSWORD_LIMITS[settings.size];
    const notes: string[] = [];
    let entries: ClueWord[] = [];
    let target = limits.words;
    if (settings.words === 'mine') {
      const { entries: own, rejected } = parseOwnClued(settings.ownWords, settings.language);
      if (rejected.length > 0) {
        const shown = rejected.slice(0, 3).join('; ');
        const more = rejected.length > 3 ? ` and ${String(rejected.length - 3)} more` : '';
        notes.push(`Left out: ${shown}${more}. Each line needs a word, a clue and letters only.`);
      }
      entries = own;
      target = own.length;
      if (own.length === 0) {
        notes.push('No usable lines yet (WORD: clue), so built-in words are shown.');
      }
    }
    if (entries.length === 0) {
      entries = pickBuiltIn(settings, random, limits.words + SPARE_WORDS, limits.side);
      target = limits.words;
    }
    const puzzle = generateCrossword(entries, limits.side, target, random);
    if (settings.words === 'mine' && puzzle.skipped.length > 0) {
      notes.push(
        `${String(puzzle.words.length)} of ${String(entries.length)} words fit. Pick a bigger grid or fewer words.`,
      );
    }
    return {
      puzzle: crosswordPuzzleBlock(context, puzzle),
      answers: crosswordAnswersBlock(context, puzzle),
      label: SIZE_NAMES[context.locale][settings.size],
      notes,
    };
  },
};

export const crossword = toAnyPuzzle(crosswordDefinition);
