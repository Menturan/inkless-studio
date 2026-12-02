import { z } from '../../lib/zod';
import { toAnyPuzzle } from '../anyPuzzle';
import type { PuzzleDefinition } from '../types';
import { generateNonogram } from './generate';
import { nonogramAnswersBlock, nonogramPuzzleBlock } from './layout';

export const nonogramSettingsSchema = z
  .object({
    /** 'random' or a picture id. */
    picture: z.string().catch('random'),
    size: z.union([z.literal(10), z.literal(15)]).catch(10),
  })
  .catch({ picture: 'random', size: 10 });
export type NonogramSettings = z.infer<typeof nonogramSettingsSchema>;

export const nonogramDefinition: PuzzleDefinition<NonogramSettings> = {
  kind: 'nonogram',
  group: 'logic',
  name: 'Nonogram',
  blurb: 'Fill squares, find the picture',
  howTo:
    'The numbers beside each row and above each column give the lengths of the runs of filled squares in that line, in order, with at least one empty square between runs. Fill the right squares to reveal the picture.',
  printedName: () => 'Nonogram',
  rules: (locale) => ({
    text:
      locale === 'sv'
        ? 'Siffrorna vid varje rad och ovanför varje kolumn visar hur långa sammanhängande rader av ifyllda rutor det finns, i ordning, med minst en tom ruta emellan. Fyll i rätt rutor så syns en bild.'
        : 'The numbers beside each row and above each column give the lengths of the runs of filled squares in that line, in order, with at least one empty square between runs. Fill the right squares to reveal a picture.',
  }),
  rulesPrintedByDefault: true,
  hasAnswers: true,
  settingsSchema: nonogramSettingsSchema,
  defaultSettings: { picture: 'random', size: 10 },
  printLocale: (_settings, deviceLocale) => deviceLocale,
  build: (settings, random, context) => {
    const puzzle = generateNonogram(settings, random);
    const notes: string[] = [];
    if (puzzle.fellBack) {
      notes.push(
        `That picture has no ${String(settings.size)} × ${String(settings.size)} version, so a random one was used.`,
      );
    }
    return {
      puzzle: nonogramPuzzleBlock(context, puzzle),
      answers: nonogramAnswersBlock(context, puzzle, context.locale),
      label: `${String(settings.size)} × ${String(settings.size)}`,
      notes,
    };
  },
};

export const nonogram = toAnyPuzzle(nonogramDefinition);
