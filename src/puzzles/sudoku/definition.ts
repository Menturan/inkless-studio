import { z } from '../../lib/zod';
import { toAnyPuzzle } from '../anyPuzzle';
import type { PrintLocale, PuzzleDefinition } from '../types';
import { SUDOKU_LEVELS, generateSudoku, type SudokuLevel } from './generate';
import { sudokuAnswersBlock, sudokuPuzzleBlock } from './layout';

export const sudokuSettingsSchema = z
  .object({
    level: z.enum(SUDOKU_LEVELS).catch('medium'),
  })
  .catch({ level: 'medium' });
export type SudokuSettings = z.infer<typeof sudokuSettingsSchema>;

const LEVEL_NAMES: Record<PrintLocale, Record<SudokuLevel, string>> = {
  sv: { easy: 'Lätt', medium: 'Medel', hard: 'Svår', expert: 'Expert' },
  en: { easy: 'Easy', medium: 'Medium', hard: 'Hard', expert: 'Expert' },
};

export const sudokuDefinition: PuzzleDefinition<SudokuSettings> = {
  kind: 'sudoku',
  group: 'classic',
  name: 'Sudoku',
  blurb: 'Easy to expert, 9 × 9',
  howTo:
    'Fill the grid so every row, every column and every 3×3 box holds the digits 1 to 9 once each.',
  printedName: () => 'Sudoku',
  rules: (locale) => ({
    text:
      locale === 'sv'
        ? 'Fyll rutnätet så att varje rad, kolumn och 3×3-ruta innehåller siffrorna 1–9 en gång vardera.'
        : 'Fill the grid so every row, column and 3×3 box holds 1–9 once each.',
  }),
  rulesPrintedByDefault: false,
  hasAnswers: true,
  settingsSchema: sudokuSettingsSchema,
  defaultSettings: { level: 'medium' },
  printLocale: (_settings, deviceLocale) => deviceLocale,
  build: (settings, random, context) => {
    const puzzle = generateSudoku(settings.level, random);
    return {
      puzzle: sudokuPuzzleBlock(context, puzzle),
      answers: sudokuAnswersBlock(context, puzzle),
      label: LEVEL_NAMES[context.locale][settings.level],
      notes: [],
    };
  },
};

export const sudoku = toAnyPuzzle(sudokuDefinition);
