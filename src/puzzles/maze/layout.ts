import type { DocElement } from '../../document/schema';
import { snap, symbolPath } from '../layoutKit';
import type { Block, LayoutContext } from '../types';
import { num } from './frame';
import {
  generateRoundMaze,
  generateSquareMaze,
  passageKey,
  type MazeSize,
  type RoundMaze,
  type SquareMaze,
} from './generate';

/** Cell size and wall width in dots of a square maze. */
export const SQUARE_CELL: Record<MazeSize, { cell: number; wall: number }> = {
  small: { cell: 40, wall: 4 },
  medium: { cell: 28, wall: 4 },
  large: { cell: 22, wall: 3 },
};

/** Ring count, ring wall width of the round maze. */
export const ROUND_WALL: Record<MazeSize, number> = { small: 4, medium: 4, large: 3 };

/** Room above and below a maze for the entrance and exit arrows. */
const ARROW_ZONE = 28;
const ARROW_SIZE = 24;
const ARROW_STROKE = 3;
/** Thick enough to stand out from the walls, thin enough to fit a corridor with room to spare. */
const MAX_SOLUTION_WIDTH = 10;

function solutionWidth(corridor: number): number {
  return Math.min(MAX_SOLUTION_WIDTH, Math.round(corridor * 0.4));
}
/** Keeps a symbol's path text well below the schema's 10,000-character limit per string. */
const CHUNK_CHARS = 8000;

export const MIN_LENGTH_MM = 40;
export const MAX_LENGTH_MM = 300;

/** Whole subpaths packed into strings below the size limit. */
function chunkSubpaths(subpaths: readonly string[]): string[] {
  const chunks: string[] = [];
  let current = '';
  for (const subpath of subpaths) {
    if (current !== '' && current.length + subpath.length > CHUNK_CHARS) {
      chunks.push(current);
      current = '';
    }
    current += subpath;
  }
  if (current !== '') chunks.push(current);
  return chunks;
}

interface SymbolSpec {
  left: number;
  top: number;
  side: number;
  subpaths: readonly string[];
  strokeWidth: number;
  name: string;
}

function symbols(context: LayoutContext, spec: SymbolSpec): DocElement[] {
  return chunkSubpaths(spec.subpaths).map((data) =>
    symbolPath(context, {
      x: spec.left,
      y: spec.top,
      size: spec.side,
      viewBox: spec.side,
      data,
      strokeWidth: spec.strokeWidth,
      name: spec.name,
    }),
  );
}

/** A small arrow pointing down, its tip at the bottom. */
function arrow(context: LayoutContext, centreX: number, top: number): DocElement {
  return symbolPath(context, {
    x: snap(centreX - ARROW_SIZE / 2),
    y: top,
    size: ARROW_SIZE,
    viewBox: ARROW_SIZE,
    data: 'M12 3V21M5 14L12 21L19 14',
    strokeWidth: ARROW_STROKE,
    name: 'Arrow',
  });
}

/** Rows of a square maze that fill `lengthMm` (the arrows and walls included). */
export function squareRows(size: MazeSize, lengthMm: number, dotsPerMm: number): number {
  const { cell, wall } = SQUARE_CELL[size];
  return Math.max(3, Math.floor((lengthMm * dotsPerMm - 2 * ARROW_ZONE - wall) / cell));
}

export function squareColumns(context: LayoutContext, size: MazeSize): number {
  const { cell, wall } = SQUARE_CELL[size];
  return Math.max(3, Math.floor((context.width - wall) / cell));
}

interface SquareGeometry {
  cell: number;
  wall: number;
  /** Left edge of the maze (outer edge of the left wall). */
  left: number;
  gridWidth: number;
  rowsPerBand: number;
}

function squareGeometry(context: LayoutContext, size: MazeSize, maze: SquareMaze): SquareGeometry {
  const { cell, wall } = SQUARE_CELL[size];
  const gridWidth = maze.cols * cell;
  return {
    cell,
    wall,
    left: Math.floor((context.width - gridWidth - wall) / 2),
    gridWidth,
    // A band is a square symbol as wide as the maze, so a band's height never exceeds it.
    rowsPerBand: Math.max(1, Math.floor(gridWidth / cell)),
  };
}

/** Walls of the rows in one band as merged runs (local coordinates, row 0 of the band at the top). */
function squareWallPaths(
  maze: SquareMaze,
  g: SquareGeometry,
  first: number,
  last: number,
): string[] {
  const half = g.wall / 2;
  const x = (c: number): number => half + c * g.cell;
  const y = (r: number): number => half + (r - first) * g.cell;
  const subpaths: string[] = [];
  const lastLine = last === maze.rows ? maze.rows : last - 1;
  for (let r = first; r <= lastLine; r++) {
    let start = -1;
    for (let c = 0; c <= maze.cols; c++) {
      const wall = c < maze.cols && maze.horizontal[r * maze.cols + c] === true;
      if (wall && start < 0) start = c;
      if (!wall && start >= 0) {
        subpaths.push(`M${num(x(start))} ${num(y(r))}H${num(x(c))}`);
        start = -1;
      }
    }
  }
  for (let c = 0; c <= maze.cols; c++) {
    let start = -1;
    for (let r = first; r <= last; r++) {
      const wall = r < last && maze.vertical[r * (maze.cols + 1) + c] === true;
      if (wall && start < 0) start = r;
      if (!wall && start >= 0) {
        subpaths.push(`M${num(x(c))} ${num(y(start))}V${num(y(r))}`);
        start = -1;
      }
    }
  }
  return subpaths;
}

/** The solution as merged straight runs, each assigned to the band it starts in. */
function squareSolutionPaths(maze: SquareMaze, g: SquareGeometry): Map<number, string[]> {
  const half = g.wall / 2;
  const points: [number, number][] = [[maze.entranceColumn + 0.5, 0]];
  for (const cell of maze.solution) {
    points.push([(cell % maze.cols) + 0.5, Math.floor(cell / maze.cols) + 0.5]);
  }
  points.push([maze.exitColumn + 0.5, maze.rows]);
  // Merge collinear steps.
  const corners: [number, number][] = [];
  points.forEach((point, index) => {
    const before = points[index - 1];
    const after = points[index + 1];
    if (
      before !== undefined &&
      after !== undefined &&
      ((before[0] === point[0] && point[0] === after[0]) ||
        (before[1] === point[1] && point[1] === after[1]))
    ) {
      return;
    }
    corners.push(point);
  });
  const bands = new Map<number, string[]>();
  // One continuous line, written per band so every symbol stays small: a run per band change.
  let currentBand = -1;
  let data = '';
  const flush = (): void => {
    if (data !== '') bands.set(currentBand, [...(bands.get(currentBand) ?? []), data]);
    data = '';
  };
  const bandOf = (row: number): number =>
    Math.min(
      Math.floor(Math.max(0, row - 0.5) / g.rowsPerBand),
      Math.floor((maze.rows - 1) / g.rowsPerBand),
    );
  for (let i = 0; i + 1 < corners.length; i++) {
    const from = corners[i];
    const to = corners[i + 1];
    if (from === undefined || to === undefined) continue;
    const band = bandOf(Math.min(from[1], to[1]) + 0.5);
    if (band !== currentBand) {
      flush();
      currentBand = band;
    }
    const top = band * g.rowsPerBand;
    const fx = half + from[0] * g.cell;
    const fy = half + (from[1] - top) * g.cell;
    const tx = half + to[0] * g.cell;
    const ty = half + (to[1] - top) * g.cell;
    data += `${data === '' ? `M${num(fx)} ${num(fy)}` : ''}L${num(tx)} ${num(ty)}`;
  }
  flush();
  return bands;
}

function squareBlock(
  context: LayoutContext,
  size: MazeSize,
  maze: SquareMaze,
  withSolution: boolean,
): Block {
  const g = squareGeometry(context, size, maze);
  const elements: DocElement[] = [];
  const side = g.gridWidth + g.wall;
  const bandCount = Math.ceil(maze.rows / g.rowsPerBand);
  for (let band = 0; band < bandCount; band++) {
    const first = band * g.rowsPerBand;
    const last = Math.min(maze.rows, first + g.rowsPerBand);
    elements.push(
      ...symbols(context, {
        left: g.left,
        top: ARROW_ZONE + first * g.cell,
        side,
        subpaths: squareWallPaths(maze, g, first, last),
        strokeWidth: g.wall,
        name: 'Maze walls',
      }),
    );
  }
  if (withSolution) {
    for (const [band, subpaths] of squareSolutionPaths(maze, g)) {
      elements.push(
        ...symbols(context, {
          left: g.left,
          top: ARROW_ZONE + band * g.rowsPerBand * g.cell,
          side,
          subpaths,
          strokeWidth: solutionWidth(g.cell),
          name: 'Solution',
        }),
      );
    }
  }
  const mazeHeight = maze.rows * g.cell + g.wall;
  elements.push(
    arrow(context, g.left + g.wall / 2 + (maze.entranceColumn + 0.5) * g.cell, 2),
    arrow(
      context,
      g.left + g.wall / 2 + (maze.exitColumn + 0.5) * g.cell,
      ARROW_ZONE + mazeHeight + 2,
    ),
  );
  return { elements, height: ARROW_ZONE + mazeHeight + ARROW_ZONE };
}

export function squareMazeBlocks(
  context: LayoutContext,
  size: MazeSize,
  lengthMm: number,
  random: Parameters<typeof generateSquareMaze>[2],
): { puzzle: Block; answers: Block; cols: number; rows: number } {
  const cols = squareColumns(context, size);
  const rows = squareRows(size, lengthMm, context.dotsPerMm);
  const maze = generateSquareMaze(cols, rows, random);
  return {
    puzzle: squareBlock(context, size, maze, false),
    answers: squareBlock(context, size, maze, true),
    cols,
    rows,
  };
}

// ---- round (theta) maze ----

interface RoundGeometry {
  centreX: number;
  centreY: number;
  /** Radius of the outer wall's centre line. */
  outer: number;
  /** Ring height. */
  ring: number;
  wall: number;
  /** Angle offset in turns so that the first outer cell is centred on the top. */
  offset: number;
  frameLeft: number;
  frameTop: number;
  side: number;
}

function roundGeometry(context: LayoutContext, size: MazeSize, maze: RoundMaze): RoundGeometry {
  const wall = ROUND_WALL[size];
  const rings = maze.ringCounts.length;
  const outer = Math.floor((context.width - wall) / 2);
  const side = 2 * outer + wall;
  const centreX = context.width / 2;
  const centreY = ARROW_ZONE + wall / 2 + outer;
  return {
    centreX,
    centreY,
    outer,
    ring: outer / rings,
    wall,
    offset: -0.5 / (maze.ringCounts[rings - 1] ?? 1),
    frameLeft: centreX - side / 2,
    frameTop: centreY - side / 2,
    side,
  };
}

function polar(g: RoundGeometry, radius: number, turns: number): string {
  const angle = 2 * Math.PI * (g.offset + turns);
  const x = g.centreX + radius * Math.sin(angle) - g.frameLeft;
  const y = g.centreY - radius * Math.cos(angle) - g.frameTop;
  return `${num(x)} ${num(y)}`;
}

/** Arc commands (each at most a quarter turn) from `from` to `to` turns at one radius. */
function arcCommands(g: RoundGeometry, radius: number, from: number, to: number): string {
  const delta = to - from;
  const pieces = Math.max(1, Math.ceil(Math.abs(delta) / 0.25));
  const sweep = delta >= 0 ? 1 : 0;
  let data = '';
  for (let i = 1; i <= pieces; i++) {
    data += `A${num(radius)} ${num(radius)} 0 0 ${String(sweep)} ${polar(g, radius, from + (delta * i) / pieces)}`;
  }
  return data;
}

function roundWallPaths(maze: RoundMaze, g: RoundGeometry): string[] {
  const rings = maze.ringCounts.length;
  const subpaths: string[] = [];
  const arcs = new Map<number, [number, number][]>();
  const addArc = (ringRadiusIndex: number, from: number, to: number): void => {
    const list = arcs.get(ringRadiusIndex) ?? [];
    list.push([from, to]);
    arcs.set(ringRadiusIndex, list);
  };
  for (let k = 1; k < rings; k++) {
    const count = maze.ringCounts[k] ?? 1;
    const start = maze.ringStart[k] ?? 0;
    for (let j = 0; j < count; j++) {
      const cell = start + j;
      // Radial wall after this cell.
      const next = start + ((j + 1) % count);
      if (!maze.passages.has(passageKey(cell, next))) {
        const turns = (j + 1) / count;
        subpaths.push(`M${polar(g, k * g.ring, turns)}L${polar(g, (k + 1) * g.ring, turns)}`);
      }
      // Wall on the inner side of this cell.
      const inner = maze.ringCounts[k - 1] ?? 1;
      const parent =
        k === 1 ? 0 : (maze.ringStart[k - 1] ?? 0) + (count === inner ? j : Math.floor(j / 2));
      if (!maze.passages.has(passageKey(cell, parent))) addArc(k, j / count, (j + 1) / count);
      // Outer wall, with the entrance and the exit left open.
      if (k === rings - 1 && cell !== maze.entranceCell && cell !== maze.exitCell) {
        addArc(rings, j / count, (j + 1) / count);
      }
    }
  }
  for (const [index, list] of arcs) {
    const radius = index * g.ring;
    const sorted = [...list].sort((a, b) => a[0] - b[0]);
    let run: [number, number] | null = null;
    const finish = (): void => {
      if (run !== null) {
        subpaths.push(`M${polar(g, radius, run[0])}${arcCommands(g, radius, run[0], run[1])}`);
      }
    };
    for (const arc of sorted) {
      if (run !== null && Math.abs(arc[0] - run[1]) < 1e-9) run[1] = arc[1];
      else {
        finish();
        run = [arc[0], arc[1]];
      }
    }
    finish();
  }
  return subpaths;
}

/** Centre of a cell: its radius and its angle in turns. */
function cellCentre(
  maze: RoundMaze,
  cell: number,
): { ring: number; radius: number; turns: number } {
  let ring = 0;
  while (ring + 1 < maze.ringStart.length && (maze.ringStart[ring + 1] ?? Infinity) <= cell) ring++;
  const count = maze.ringCounts[ring] ?? 1;
  return {
    ring,
    radius: ring,
    turns: ring === 0 ? 0 : (cell - (maze.ringStart[ring] ?? 0) + 0.5) / count,
  };
}

function roundSolutionPath(maze: RoundMaze, g: RoundGeometry): string {
  const mid = (ring: number): number => (ring === 0 ? 0 : (ring + 0.5) * g.ring);
  const first = maze.solution[0];
  if (first === undefined) return '';
  const entrance = cellCentre(maze, first);
  const outside = (maze.ringCounts.length + 0.15) * g.ring;
  let data = `M${polar(g, outside, entrance.turns)}L${polar(g, mid(entrance.ring), entrance.turns)}`;
  let ring = entrance.ring;
  let turns = entrance.turns;
  for (const cell of maze.solution.slice(1)) {
    const next = cellCentre(maze, cell);
    const shortest = (from: number, to: number): number => {
      let delta = to - from;
      while (delta > 0.5) delta -= 1;
      while (delta < -0.5) delta += 1;
      return from + delta;
    };
    if (next.ring === ring) {
      const target = shortest(turns, next.turns);
      data += arcCommands(g, mid(ring), turns, target);
      turns = next.turns;
    } else if (next.ring < ring) {
      data += `L${polar(g, mid(next.ring), turns)}`;
      if (next.ring > 0) {
        data += arcCommands(g, mid(next.ring), turns, shortest(turns, next.turns));
      }
      turns = next.turns;
    } else {
      if (ring > 0) data += arcCommands(g, mid(ring), turns, shortest(turns, next.turns));
      data += `L${polar(g, mid(next.ring), next.turns)}`;
      turns = next.turns;
    }
    ring = next.ring;
  }
  data += `L${polar(g, outside, turns)}`;
  return data;
}

function roundBlock(
  context: LayoutContext,
  size: MazeSize,
  maze: RoundMaze,
  withSolution: boolean,
): Block {
  const g = roundGeometry(context, size, maze);
  const elements: DocElement[] = symbols(context, {
    left: g.frameLeft,
    top: g.frameTop,
    side: g.side,
    subpaths: roundWallPaths(maze, g),
    strokeWidth: g.wall,
    name: 'Maze walls',
  });
  if (withSolution) {
    elements.push(
      ...symbols(context, {
        left: g.frameLeft,
        top: g.frameTop,
        side: g.side,
        subpaths: [roundSolutionPath(maze, g)],
        strokeWidth: solutionWidth(g.ring),
        name: 'Solution',
      }),
    );
  }
  const diameter = 2 * g.outer + g.wall;
  elements.push(arrow(context, g.centreX, 2), arrow(context, g.centreX, ARROW_ZONE + diameter + 2));
  return { elements, height: ARROW_ZONE + diameter + ARROW_ZONE };
}

export function roundMazeBlocks(
  context: LayoutContext,
  size: MazeSize,
  rings: number,
  random: Parameters<typeof generateRoundMaze>[1],
): { puzzle: Block; answers: Block } {
  const maze = generateRoundMaze(rings, random);
  return {
    puzzle: roundBlock(context, size, maze, false),
    answers: roundBlock(context, size, maze, true),
  };
}
