/**
 * Line solver for nonograms. It has no imports so the picture script (`scripts/`) can load it
 * straight in Node. A picture is "line solvable" when repeating line-by-line deduction fills the
 * whole grid; that also proves the solution is unique.
 */

/** Lengths of the runs of filled cells in a line (no runs gives an empty list). */
export function lineClues(line: readonly boolean[]): number[] {
  const clues: number[] = [];
  let run = 0;
  for (const filled of line) {
    if (filled) run++;
    else if (run > 0) {
      clues.push(run);
      run = 0;
    }
  }
  if (run > 0) clues.push(run);
  return clues;
}

export function rowClues(grid: readonly (readonly boolean[])[]): number[][] {
  return grid.map((row) => lineClues(row));
}

export function columnClues(grid: readonly (readonly boolean[])[]): number[][] {
  const width = grid[0]?.length ?? 0;
  return Array.from({ length: width }, (_, c) => lineClues(grid.map((row) => row[c] === true)));
}

const UNKNOWN = -1;

/**
 * Deduces one line: for every cell, whether it is empty or filled in all arrangements that fit
 * the clue and the known cells. Returns null when no arrangement fits.
 */
function solveLine(clue: readonly number[], state: readonly number[]): number[] | null {
  const length = state.length;
  const canEmpty = new Array<boolean>(length).fill(false);
  const canFill = new Array<boolean>(length).fill(false);
  const arrangement = new Array<number>(length).fill(0);
  // Minimum cells needed for clue[k..] including the gaps between them.
  const needed = new Array<number>(clue.length + 1).fill(0);
  for (let k = clue.length - 1; k >= 0; k--) {
    needed[k] = (clue[k] ?? 0) + (k < clue.length - 1 ? 1 : 0) + (needed[k + 1] ?? 0);
  }
  const seen = { any: false };

  const record = (): void => {
    seen.any = true;
    for (let i = 0; i < length; i++) {
      if (arrangement[i] === 1) canFill[i] = true;
      else canEmpty[i] = true;
    }
  };

  const place = (k: number, from: number): void => {
    if (k === clue.length) {
      for (let i = from; i < length; i++) {
        if (state[i] === 1) return;
        arrangement[i] = 0;
      }
      record();
      return;
    }
    const size = clue[k] ?? 0;
    for (let start = from; start + (needed[k] ?? 0) <= length; start++) {
      // Cells from..start-1 are empty.
      if (start > from && state[start - 1] === 1) break;
      for (let i = from; i < start; i++) arrangement[i] = 0;
      let fits = true;
      for (let i = start; i < start + size; i++) {
        if (state[i] === 0) {
          fits = false;
          break;
        }
        arrangement[i] = 1;
      }
      if (!fits) continue;
      const after = start + size;
      if (after < length) {
        if (state[after] === 1) continue;
        arrangement[after] = 0;
      }
      place(k + 1, Math.min(length, after + 1));
    }
  };
  place(0, 0);
  if (!seen.any) return null;
  return state.map((known, i) => {
    if (known !== UNKNOWN) return known;
    if (canFill[i] === true && canEmpty[i] !== true) return 1;
    if (canEmpty[i] === true && canFill[i] !== true) return 0;
    return UNKNOWN;
  });
}

/**
 * Solves a nonogram by line deduction alone. Returns the filled grid, or null when the clues
 * contradict each other or deduction gets stuck (the puzzle then needs guessing or has several
 * solutions).
 */
export function solveByLines(
  rows: readonly (readonly number[])[],
  columns: readonly (readonly number[])[],
): boolean[][] | null {
  const height = rows.length;
  const width = columns.length;
  const cells = Array.from({ length: height }, () => new Array<number>(width).fill(UNKNOWN));
  let changed = true;
  while (changed) {
    changed = false;
    for (let r = 0; r < height; r++) {
      const row = cells[r];
      if (row === undefined) return null;
      const solved = solveLine(rows[r] ?? [], row);
      if (solved === null) return null;
      solved.forEach((value, c) => {
        if (value !== row[c]) {
          row[c] = value;
          changed = true;
        }
      });
    }
    for (let c = 0; c < width; c++) {
      const column = cells.map((row) => row[c] ?? UNKNOWN);
      const solved = solveLine(columns[c] ?? [], column);
      if (solved === null) return null;
      solved.forEach((value, r) => {
        const row = cells[r];
        if (row !== undefined && value !== row[c]) {
          row[c] = value;
          changed = true;
        }
      });
    }
  }
  if (cells.some((row) => row.some((value) => value === UNKNOWN))) return null;
  return cells.map((row) => row.map((value) => value === 1));
}

/** True when line deduction alone solves the picture's own clues back to the picture. */
export function isLineSolvable(grid: readonly (readonly boolean[])[]): boolean {
  const solved = solveByLines(rowClues(grid), columnClues(grid));
  if (solved === null) return false;
  return solved.every((row, r) => row.every((value, c) => value === (grid[r]?.[c] === true)));
}
