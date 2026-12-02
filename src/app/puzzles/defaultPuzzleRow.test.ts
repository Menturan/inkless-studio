import { afterEach, describe, expect, it, vi } from 'vitest';
import { z } from '../../lib/zod';
import { toAnyPuzzle } from '../../puzzles/anyPuzzle';
import { sudoku } from '../../puzzles/sudoku/definition';
import type { PuzzleDefinition } from '../../puzzles/types';
import { defaultPuzzleRow } from './defaultPuzzleRow';

const wordSettings = z.object({ language: z.enum(['sv', 'en']).catch('en'), size: z.number() });
type WordSettings = z.infer<typeof wordSettings>;

const words = toAnyPuzzle<WordSettings>({
  kind: 'word-search',
  group: 'classic',
  name: 'Word search',
  blurb: '',
  howTo: '',
  printedName: (locale) => (locale === 'sv' ? 'Ordfläta' : 'Word search'),
  rules: () => ({ text: '' }),
  rulesPrintedByDefault: true,
  hasAnswers: true,
  settingsSchema: wordSettings,
  defaultSettings: { language: 'en', size: 10 },
  printLocale: (settings) => settings.language,
  build: () => ({ puzzle: { elements: [], height: 0 }, answers: null, label: '', notes: [] }),
} satisfies PuzzleDefinition<WordSettings>);

afterEach(() => {
  vi.unstubAllGlobals();
});

describe('defaultPuzzleRow', () => {
  it('uses the kind defaults and a valid new code', () => {
    const row = defaultPuzzleRow(sudoku);
    expect(row).toMatchObject({
      kind: 'sudoku',
      settings: { level: 'medium' },
      heading: 'Sudoku',
      footer: '',
      printRules: false,
      answers: 'separate',
      printSettings: { darkness: 3, mode: '1bpp' },
    });
    expect(row.code).toMatch(/^[2-9A-HJ-NP-Z]{4}$/);
  });

  it('gives word puzzles the device language and its printed name', () => {
    vi.stubGlobal('navigator', { languages: ['sv-SE'], language: 'sv-SE' });
    const row = defaultPuzzleRow(words);
    expect(row.settings).toEqual({ language: 'sv', size: 10 });
    expect(row.heading).toBe('Ordfläta');
    expect(row.printRules).toBe(true);
  });
});
