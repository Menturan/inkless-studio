import { z } from '../../lib/zod';
import { toAnyPuzzle } from '../anyPuzzle';
import type { PrintLocale, PuzzleDefinition } from '../types';
import { MAZE_SHAPES, MAZE_SIZES, ROUND_RINGS, type MazeShape, type MazeSize } from './generate';
import { MAX_LENGTH_MM, MIN_LENGTH_MM, roundMazeBlocks, squareMazeBlocks } from './layout';

export const DEFAULT_LENGTH_MM = 80;

export const mazeSettingsSchema = z
  .object({
    shape: z.enum(MAZE_SHAPES).catch('square'),
    size: z.enum(MAZE_SIZES).catch('medium'),
    lengthMm: z.number().min(MIN_LENGTH_MM).max(MAX_LENGTH_MM).catch(DEFAULT_LENGTH_MM),
  })
  .catch({ shape: 'square', size: 'medium', lengthMm: DEFAULT_LENGTH_MM });
export type MazeSettings = z.infer<typeof mazeSettingsSchema>;

export { MAX_LENGTH_MM, MIN_LENGTH_MM };

const SIZE_NAMES: Record<PrintLocale, Record<MazeSize, string>> = {
  sv: { small: 'Liten', medium: 'Medel', large: 'Stor' },
  en: { small: 'Small', medium: 'Medium', large: 'Large' },
};
const SHAPE_NAMES: Record<PrintLocale, Record<MazeShape, string>> = {
  sv: { square: 'Fyrkantig', round: 'Rund' },
  en: { square: 'Square', round: 'Round' },
};

export const mazeDefinition: PuzzleDefinition<MazeSettings> = {
  kind: 'maze',
  group: 'classic',
  name: 'Maze',
  blurb: 'Any length, square or round',
  howTo:
    'Find the way from the entrance to the exit without crossing a wall. A square maze grows downwards to the length you choose; a round maze has a fixed size.',
  printedName: (locale) => (locale === 'sv' ? 'Labyrint' : 'Maze'),
  rules: (locale) => ({
    text:
      locale === 'sv'
        ? 'Hitta vägen från ingången till utgången utan att korsa någon vägg.'
        : 'Find the way from the entrance to the exit without crossing a wall.',
  }),
  rulesPrintedByDefault: false,
  hasAnswers: true,
  settingsSchema: mazeSettingsSchema,
  defaultSettings: { shape: 'square', size: 'medium', lengthMm: DEFAULT_LENGTH_MM },
  printLocale: (_settings, deviceLocale) => deviceLocale,
  build: (settings, random, context) => {
    const blocks =
      settings.shape === 'round'
        ? roundMazeBlocks(context, settings.size, ROUND_RINGS[settings.size], random)
        : squareMazeBlocks(context, settings.size, settings.lengthMm, random);
    const detail =
      settings.shape === 'round'
        ? SHAPE_NAMES[context.locale].round
        : `${String(settings.lengthMm)} mm`;
    return {
      puzzle: blocks.puzzle,
      answers: blocks.answers,
      label: `${SIZE_NAMES[context.locale][settings.size]} · ${detail}`,
      notes: [],
    };
  },
};

export const maze = toAnyPuzzle(mazeDefinition);
