import { describe, expect, it } from 'vitest';
import { sudoku } from './sudoku/definition';

describe('toAnyPuzzle', () => {
  it('falls back to defaults for broken or missing settings', () => {
    expect(sudoku.parseSettings(undefined)).toEqual({ level: 'medium' });
    expect(sudoku.parseSettings({})).toEqual({ level: 'medium' });
    expect(sudoku.parseSettings({ level: 'nope' })).toEqual({ level: 'medium' });
    expect(sudoku.parseSettings({ level: 'hard' })).toEqual({ level: 'hard' });
  });

  it('exposes the default settings and print locale', () => {
    expect(sudoku.defaultSettings()).toEqual({ level: 'medium' });
    expect(sudoku.printLocale({ level: 'easy' }, 'sv')).toBe('sv');
  });
});
