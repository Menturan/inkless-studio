import { BinaryThumbnail } from '../thumbnails/BinaryThumbnail';
import { BinaryPanel } from './BinaryPanel';
import { SlitherlinkThumbnail } from '../thumbnails/SlitherlinkThumbnail';
import { SlitherlinkPanel } from './SlitherlinkPanel';
import { StarBattleThumbnail } from '../thumbnails/StarBattleThumbnail';
import { StarBattlePanel } from './StarBattlePanel';
import { MazeThumbnail } from '../thumbnails/MazeThumbnail';
import { MazePanel } from './MazePanel';
import type { PuzzleKind } from '../../../puzzles/types';
import { CrosswordThumbnail } from '../thumbnails/CrosswordThumbnail';
import { SudokuThumbnail } from '../thumbnails/SudokuThumbnail';
import { WordScrambleThumbnail } from '../thumbnails/WordScrambleThumbnail';
import { WordSearchThumbnail } from '../thumbnails/WordSearchThumbnail';
import { CrosswordPanel } from './CrosswordPanel';
import { SudokuPanel } from './SudokuPanel';
import { WordScramblePanel } from './WordScramblePanel';
import { WordSearchPanel } from './WordSearchPanel';
import type { PuzzleUi } from './types';

/** The settings panel and chooser picture of each kind that has a screen (the rest follow). */
export const PUZZLE_UI: Partial<Record<PuzzleKind, PuzzleUi>> = {
  sudoku: { Panel: SudokuPanel, Thumbnail: SudokuThumbnail },
  crossword: { Panel: CrosswordPanel, Thumbnail: CrosswordThumbnail },
  'word-search': { Panel: WordSearchPanel, Thumbnail: WordSearchThumbnail },
  maze: { Panel: MazePanel, Thumbnail: MazeThumbnail },
  binary: { Panel: BinaryPanel, Thumbnail: BinaryThumbnail },
  slitherlink: { Panel: SlitherlinkPanel, Thumbnail: SlitherlinkThumbnail },
  'star-battle': { Panel: StarBattlePanel, Thumbnail: StarBattleThumbnail },
  'word-scramble': { Panel: WordScramblePanel, Thumbnail: WordScrambleThumbnail },
};

export function puzzleUi(kind: string): PuzzleUi | undefined {
  for (const [candidate, ui] of Object.entries(PUZZLE_UI)) {
    if (candidate === kind) return ui;
  }
  return undefined;
}
