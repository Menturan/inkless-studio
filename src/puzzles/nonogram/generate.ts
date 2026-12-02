import { pickOne } from '../random';
import type { Random } from '../types';
import { NONOGRAM_PICTURES } from './pictures';
import type { NonogramPicture } from './pictureTypes';
import { columnClues, rowClues } from './solver';

export const NONOGRAM_SIZES = [10, 15] as const;
export type NonogramSize = (typeof NONOGRAM_SIZES)[number];

export interface NonogramPuzzle {
  size: NonogramSize;
  picture: NonogramPicture;
  /** The solution, row by row. */
  grid: boolean[][];
  rowClues: number[][];
  columnClues: number[][];
  /** The requested picture has no bitmap at this size, so a random one was used. */
  fellBack: boolean;
}

/** The pictures that exist at a size, in list order. */
export function picturesForSize(size: NonogramSize): NonogramPicture[] {
  return NONOGRAM_PICTURES.filter((picture) => picture.bitmaps[size] !== undefined);
}

function toGrid(rows: readonly string[]): boolean[][] {
  return rows.map((row) => Array.from(row, (character) => character === '#'));
}

/** A nonogram of a curated picture (or a random one); every picture is line solvable. */
export function generateNonogram(
  settings: { picture: string; size: NonogramSize },
  random: Random,
): NonogramPuzzle {
  const candidates = picturesForSize(settings.size);
  const [first, ...rest] = candidates;
  if (first === undefined) throw new Error('No nonogram pictures');
  const anyPicture = pickOne(random, [first, ...rest]);
  const requested =
    settings.picture === 'random'
      ? undefined
      : candidates.find((picture) => picture.id === settings.picture);
  const picture = requested ?? anyPicture;
  const rows = picture.bitmaps[settings.size];
  if (rows === undefined) throw new Error('Picture has no bitmap at this size');
  const grid = toGrid(rows);
  return {
    size: settings.size,
    picture,
    grid,
    rowClues: rowClues(grid),
    columnClues: columnClues(grid),
    fellBack: settings.picture !== 'random' && requested === undefined,
  };
}
