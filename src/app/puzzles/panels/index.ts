import type { PuzzleKind } from '../../../puzzles/types';
import { SudokuThumbnail } from '../thumbnails/SudokuThumbnail';
import { SudokuPanel } from './SudokuPanel';
import type { PuzzleUi } from './types';

/** The settings panel and chooser picture of each kind that has a screen (the rest follow). */
export const PUZZLE_UI: Partial<Record<PuzzleKind, PuzzleUi>> = {
  sudoku: { Panel: SudokuPanel, Thumbnail: SudokuThumbnail },
};

export function puzzleUi(kind: string): PuzzleUi | undefined {
  for (const [candidate, ui] of Object.entries(PUZZLE_UI)) {
    if (candidate === kind) return ui;
  }
  return undefined;
}
