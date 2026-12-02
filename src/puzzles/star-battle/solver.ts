/**
 * Star battle solver: row-by-row search. Every row, column and region gets `stars` stars and no
 * two stars touch, not even diagonally. A solution is the list of star cells (row-major
 * indices), in row order.
 */
export interface StarGrid {
  size: number;
  stars: number;
  /** Region number (0 to size - 1) of each cell, row-major. */
  regions: readonly number[];
}

function combinations(size: number, stars: number): number[][] {
  const result: number[][] = [];
  const pick = (start: number, chosen: number[]): void => {
    if (chosen.length === stars) {
      result.push([...chosen]);
      return;
    }
    for (let c = start; c < size; c++) pick(c + 2, [...chosen, c]);
  };
  pick(0, []);
  return result;
}

const COMBINATION_CACHE = new Map<string, number[][]>();

/** Column sets for one row: `stars` columns, no two side by side. */
export function rowChoices(size: number, stars: number): number[][] {
  const key = `${String(size)}:${String(stars)}`;
  let choices = COMBINATION_CACHE.get(key);
  if (choices === undefined) {
    choices = combinations(size, stars);
    COMBINATION_CACHE.set(key, choices);
  }
  return choices;
}

interface RowChoice {
  columns: number[];
  /** Columns of the stars as a bit mask. */
  mask: number;
  /** The mask widened by one column on each side (cells a star in the next row may not use). */
  reach: number;
  /** Region of each star. */
  regions: number[];
}

/** Solutions (up to `limit`), each a sorted list of star cells. */
export function solveStarBattle(grid: StarGrid, limit: number): number[][] {
  const { size, stars, regions } = grid;
  const choicesByRow: RowChoice[][] = Array.from({ length: size }, (_, row) =>
    rowChoices(size, stars).map((columns) => {
      const mask = columns.reduce((bits, c) => bits | (1 << c), 0);
      return {
        columns,
        mask,
        reach: mask | (mask << 1) | (mask >> 1),
        regions: columns.map((c) => regions[row * size + c] ?? 0),
      };
    }),
  );
  const columnCount = new Array<number>(size).fill(0);
  const regionCount = new Array<number>(size).fill(0);
  // regionRowsLeft[g * (size + 1) + r]: rows r.. that contain a cell of region g.
  const regionRowsLeft = new Array<number>(size * (size + 1)).fill(0);
  for (let r = size - 1; r >= 0; r--) {
    for (let g = 0; g < size; g++) {
      let has = 0;
      for (let c = 0; c < size; c++) if (regions[r * size + c] === g) has = 1;
      regionRowsLeft[g * (size + 1) + r] = (regionRowsLeft[g * (size + 1) + r + 1] ?? 0) + has;
    }
  }
  const solutions: number[][] = [];
  const placed: number[] = [];
  let fullColumns = 0;

  const feasible = (nextRow: number): boolean => {
    const rowsLeft = size - nextRow;
    for (let c = 0; c < size; c++) if (stars - (columnCount[c] ?? 0) > rowsLeft) return false;
    for (let g = 0; g < size; g++) {
      if (stars - (regionCount[g] ?? 0) > (regionRowsLeft[g * (size + 1) + nextRow] ?? 0) * stars) {
        return false;
      }
    }
    return true;
  };

  const place = (row: number, aboveReach: number): void => {
    if (row === size) {
      solutions.push([...placed]);
      return;
    }
    for (const choice of choicesByRow[row] ?? []) {
      if (solutions.length >= limit) return;
      if ((choice.mask & (fullColumns | aboveReach)) !== 0) continue;
      let ok = true;
      let added = 0;
      for (const g of choice.regions) {
        regionCount[g] = (regionCount[g] ?? 0) + 1;
        added++;
        if ((regionCount[g] ?? 0) > stars) {
          ok = false;
          break;
        }
      }
      if (ok) {
        const previousFull = fullColumns;
        for (const c of choice.columns) {
          columnCount[c] = (columnCount[c] ?? 0) + 1;
          if ((columnCount[c] ?? 0) >= stars) fullColumns |= 1 << c;
        }
        for (const c of choice.columns) placed.push(row * size + c);
        if (feasible(row + 1)) place(row + 1, choice.reach);
        placed.length -= choice.columns.length;
        for (const c of choice.columns) columnCount[c] = (columnCount[c] ?? 0) - 1;
        fullColumns = previousFull;
      }
      for (let i = 0; i < added; i++) {
        const g = choice.regions[i] ?? 0;
        regionCount[g] = (regionCount[g] ?? 0) - 1;
      }
    }
  };
  place(0, 0);
  return solutions;
}

/** True when the stars follow every rule for the grid. */
export function isValidPlacement(grid: StarGrid, cells: readonly number[]): boolean {
  const { size, stars, regions } = grid;
  if (cells.length !== size * stars) return false;
  const rows = new Array<number>(size).fill(0);
  const columns = new Array<number>(size).fill(0);
  const counts = new Array<number>(size).fill(0);
  for (const cell of cells) {
    const r = Math.floor(cell / size);
    const c = cell % size;
    rows[r] = (rows[r] ?? 0) + 1;
    columns[c] = (columns[c] ?? 0) + 1;
    const g = regions[cell] ?? 0;
    counts[g] = (counts[g] ?? 0) + 1;
  }
  if ([...rows, ...columns, ...counts].some((count) => count !== stars)) return false;
  for (const a of cells) {
    for (const b of cells) {
      if (a >= b) continue;
      if (
        Math.abs(Math.floor(a / size) - Math.floor(b / size)) <= 1 &&
        Math.abs((a % size) - (b % size)) <= 1
      ) {
        return false;
      }
    }
  }
  return true;
}
