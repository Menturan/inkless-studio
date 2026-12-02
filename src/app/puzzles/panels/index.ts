import { NonogramThumbnail } from '../thumbnails/NonogramThumbnail';
import { NonogramPanel } from './NonogramPanel';
import { KenkenThumbnail } from '../thumbnails/KenkenThumbnail';
import { KenkenPanel } from './KenkenPanel';
import { SkyscrapersThumbnail } from '../thumbnails/SkyscrapersThumbnail';
import { SkyscrapersPanel } from './SkyscrapersPanel';
import { FutoshikiThumbnail } from '../thumbnails/FutoshikiThumbnail';
import { FutoshikiPanel } from './FutoshikiPanel';
import { DotToDotThumbnail } from '../thumbnails/DotToDotThumbnail';
import { DotToDotPanel } from './DotToDotPanel';
import { SecretCodeThumbnail } from '../thumbnails/SecretCodeThumbnail';
import { SecretCodePanel } from './SecretCodePanel';
import { MathSheetThumbnail } from '../thumbnails/MathSheetThumbnail';
import { MathSheetPanel } from './MathSheetPanel';
import { BingoThumbnail } from '../thumbnails/BingoThumbnail';
import { BingoPanel } from './BingoPanel';
import { TicTacToeThumbnail } from '../thumbnails/TicTacToeThumbnail';
import { TicTacToePanel } from './TicTacToePanel';
import { DotsAndBoxesThumbnail } from '../thumbnails/DotsAndBoxesThumbnail';
import { DotsAndBoxesPanel } from './DotsAndBoxesPanel';
import { BattleshipThumbnail } from '../thumbnails/BattleshipThumbnail';
import { BattleshipPanel } from './BattleshipPanel';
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

/** The settings panel and chooser picture of each kind that has a screen . */
export const PUZZLE_UI: Partial<Record<PuzzleKind, PuzzleUi>> = {
  sudoku: { Panel: SudokuPanel, Thumbnail: SudokuThumbnail },
  crossword: { Panel: CrosswordPanel, Thumbnail: CrosswordThumbnail },
  'word-search': { Panel: WordSearchPanel, Thumbnail: WordSearchThumbnail },
  maze: { Panel: MazePanel, Thumbnail: MazeThumbnail },
  binary: { Panel: BinaryPanel, Thumbnail: BinaryThumbnail },
  slitherlink: { Panel: SlitherlinkPanel, Thumbnail: SlitherlinkThumbnail },
  'star-battle': { Panel: StarBattlePanel, Thumbnail: StarBattleThumbnail },
  'word-scramble': { Panel: WordScramblePanel, Thumbnail: WordScrambleThumbnail },
  'dot-to-dot': { Panel: DotToDotPanel, Thumbnail: DotToDotThumbnail },
  'secret-code': { Panel: SecretCodePanel, Thumbnail: SecretCodeThumbnail },
  'math-sheet': { Panel: MathSheetPanel, Thumbnail: MathSheetThumbnail },
  bingo: { Panel: BingoPanel, Thumbnail: BingoThumbnail },
  'tic-tac-toe': { Panel: TicTacToePanel, Thumbnail: TicTacToeThumbnail },
  'dots-and-boxes': { Panel: DotsAndBoxesPanel, Thumbnail: DotsAndBoxesThumbnail },
  battleship: { Panel: BattleshipPanel, Thumbnail: BattleshipThumbnail },
  nonogram: { Panel: NonogramPanel, Thumbnail: NonogramThumbnail },
  kenken: { Panel: KenkenPanel, Thumbnail: KenkenThumbnail },
  skyscrapers: { Panel: SkyscrapersPanel, Thumbnail: SkyscrapersThumbnail },
  futoshiki: { Panel: FutoshikiPanel, Thumbnail: FutoshikiThumbnail },
};

export function puzzleUi(kind: string): PuzzleUi | undefined {
  for (const [candidate, ui] of Object.entries(PUZZLE_UI)) {
    if (candidate === kind) return ui;
  }
  return undefined;
}
