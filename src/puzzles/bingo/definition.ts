import { z } from '../../lib/zod';
import { toAnyPuzzle } from '../anyPuzzle';
import type { PuzzleDefinition } from '../types';
import { MAX_CARDS, MIN_WORDS, generateBingo, parseWords } from './generate';
import { bingoPuzzleBlock } from './layout';

export const BINGO_CONTENTS = ['numbers', 'words'] as const;

export const bingoSettingsSchema = z
  .object({
    content: z.enum(BINGO_CONTENTS).catch('numbers'),
    /** Own words, one per line or separated by commas (used when content is 'words'). */
    words: z.string().max(5_000).catch(''),
    cards: z.number().int().min(1).max(MAX_CARDS).catch(4),
    callList: z.boolean().catch(true),
  })
  .catch({ content: 'numbers', words: '', cards: 4, callList: true });
export type BingoSettings = z.infer<typeof bingoSettingsSchema>;

export const bingoDefinition: PuzzleDefinition<BingoSettings> = {
  kind: 'bingo',
  group: 'two-players',
  name: 'Bingo card',
  blurb: 'Every card different',
  howTo:
    'Hand out one card each. Call the numbers (or words) in the order of the call list; everyone crosses out what they have. The first to cross out five in a row, a column or a diagonal calls bingo. The star in the middle is free.',
  printedName: () => 'Bingo',
  rules: (locale) => ({
    text:
      locale === 'sv'
        ? 'Stryk över rutorna när de ropas upp. Stjärnan i mitten är gratis. Först med fem i rad ropar bingo!'
        : 'Cross out each square as it is called. The star is free. First to get five in a row calls bingo!',
  }),
  rulesPrintedByDefault: false,
  hasAnswers: false,
  settingsSchema: bingoSettingsSchema,
  defaultSettings: { content: 'numbers', words: '', cards: 4, callList: true },
  printLocale: (_settings, deviceLocale) => deviceLocale,
  build: (settings, random, context) => {
    const notes: string[] = [];
    let words: string[] | null = null;
    if (settings.content === 'words') {
      const parsed = parseWords(settings.words);
      if (parsed.words.length >= MIN_WORDS) {
        words = parsed.words;
        if (parsed.shortened) notes.push('Words longer than 14 letters were shortened.');
      } else {
        notes.push(
          `Bingo needs at least ${String(MIN_WORDS)} different words and you have ${String(parsed.words.length)}. Numbers are used until you add more.`,
        );
      }
    }
    const sheet = generateBingo(words, settings.cards, random);
    const label =
      context.locale === 'sv'
        ? `${String(settings.cards)} kort`
        : `${String(settings.cards)} ${settings.cards === 1 ? 'card' : 'cards'}`;
    return {
      puzzle: bingoPuzzleBlock(
        context,
        sheet.cards,
        words !== null,
        settings.callList ? sheet.callList : null,
        context.locale === 'sv' ? 'Utropslista' : 'Call list',
      ),
      answers: null,
      label,
      notes,
    };
  },
};

export const bingo = toAnyPuzzle(bingoDefinition);
