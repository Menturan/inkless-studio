import { z } from '../../lib/zod';
import { toAnyPuzzle } from '../anyPuzzle';
import type { PuzzleDefinition } from '../types';
import { fiveInARowBlock, threeInARowBlock } from './layout';

export const TIC_TAC_TOE_MODES = ['three', 'five'] as const;
export const MIN_BOARDS = 2;
export const MAX_BOARDS = 12;
export const MIN_LENGTH_MM = 40;
export const MAX_LENGTH_MM = 300;

export const ticTacToeSettingsSchema = z
  .object({
    mode: z.enum(TIC_TAC_TOE_MODES).catch('three'),
    boards: z.number().int().min(MIN_BOARDS).max(MAX_BOARDS).catch(6),
    lengthMm: z
      .number()
      .min(MIN_LENGTH_MM)
      .max(MAX_LENGTH_MM)
      .transform((value) => Math.round(value))
      .catch(100),
  })
  .catch({ mode: 'three', boards: 6, lengthMm: 100 });
export type TicTacToeSettings = z.infer<typeof ticTacToeSettingsSchema>;

export const ticTacToeDefinition: PuzzleDefinition<TicTacToeSettings> = {
  kind: 'tic-tac-toe',
  group: 'two-players',
  name: 'Tic-tac-toe',
  blurb: 'Boards for 3 or 5 in a row',
  howTo:
    'Take turns drawing X and O. On the small boards three in a row wins; on the big grid you need five in a row. Pick how many boards to print, or how long the big grid should be.',
  printedName: (locale) => (locale === 'sv' ? 'Tre i rad' : 'Tic-tac-toe'),
  rules: (locale) => ({
    text:
      locale === 'sv'
        ? 'Turas om att rita X och O. Tre i rad vinner på de små rutorna, fem i rad på det stora rutnätet.'
        : 'Take turns drawing X and O. Three in a row wins on the small boards, five in a row on the big grid.',
  }),
  rulesPrintedByDefault: false,
  hasAnswers: false,
  settingsSchema: ticTacToeSettingsSchema,
  defaultSettings: { mode: 'three', boards: 6, lengthMm: 100 },
  printLocale: (_settings, deviceLocale) => deviceLocale,
  build: (settings, _random, context) => {
    const three = settings.mode === 'three';
    const sv = context.locale === 'sv';
    return {
      puzzle: three
        ? threeInARowBlock(context, settings.boards)
        : fiveInARowBlock(context, settings.lengthMm),
      answers: null,
      label: three ? (sv ? '3 i rad' : '3 in a row') : sv ? '5 i rad' : '5 in a row',
      notes: [],
    };
  },
};

export const ticTacToe = toAnyPuzzle(ticTacToeDefinition);
