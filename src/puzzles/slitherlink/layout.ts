import type { DocElement } from '../../document/schema';
import { FONT_DISPLAY, cellText, symbolPath } from '../layoutKit';
import { num, squareFrame, type SquareFrame } from '../maze/frame';
import type { Block, LayoutContext } from '../types';
import type { SlitherlinkPuzzle } from './generate';
import { topologyOf } from './solver';

const MAX_CELL = 56;
const MARGIN = 6;
const DOT_RADIUS = 4;
const LOOP_WIDTH = 6;

interface Geometry {
  cell: number;
  left: number;
  top: number;
  gridWidth: number;
  gridHeight: number;
  /** The symbol square that covers the grid and its margin. */
  frame: SquareFrame;
}

function geometry(context: LayoutContext, puzzle: SlitherlinkPuzzle): Geometry {
  const cell = Math.min(MAX_CELL, Math.floor((context.width - 2 * MARGIN) / puzzle.cols));
  const gridWidth = cell * puzzle.cols;
  const left = Math.floor((context.width - gridWidth) / 2);
  const gridHeight = cell * puzzle.rows;
  return {
    cell,
    left,
    top: MARGIN,
    gridWidth,
    gridHeight,
    frame: squareFrame(left - MARGIN, 0, gridWidth + 2 * MARGIN, gridHeight + 2 * MARGIN),
  };
}

function dotsPath(puzzle: SlitherlinkPuzzle, g: Geometry): string {
  const parts: string[] = [];
  for (let r = 0; r <= puzzle.rows; r++) {
    for (let c = 0; c <= puzzle.cols; c++) {
      const x = g.left + c * g.cell - g.frame.left;
      const y = g.top + r * g.cell - g.frame.top;
      parts.push(
        `M${num(x - DOT_RADIUS)} ${num(y)}a${String(DOT_RADIUS)} ${String(DOT_RADIUS)} 0 1 0 ${String(2 * DOT_RADIUS)} 0a${String(DOT_RADIUS)} ${String(DOT_RADIUS)} 0 1 0 ${String(-2 * DOT_RADIUS)} 0z`,
      );
    }
  }
  return parts.join('');
}

/** The loop as closed polylines through the grid vertices. */
function loopPath(puzzle: SlitherlinkPuzzle, g: Geometry): string {
  const topology = topologyOf(puzzle.rows, puzzle.cols);
  const used = new Set<number>();
  const point = (vertex: number): string => {
    const x = g.left + (vertex % (puzzle.cols + 1)) * g.cell - g.frame.left;
    const y = g.top + Math.floor(vertex / (puzzle.cols + 1)) * g.cell - g.frame.top;
    return `${num(x)} ${num(y)}`;
  };
  let data = '';
  for (let edge = 0; edge < topology.edgeCount; edge++) {
    if (puzzle.loop[edge] !== 1 || used.has(edge)) continue;
    const pair = topology.edgeVertices[edge];
    if (pair === undefined) continue;
    const first = pair[0];
    let vertex = first;
    let current = edge;
    data += `M${point(first)}`;
    for (;;) {
      used.add(current);
      const ends = topology.edgeVertices[current];
      if (ends === undefined) break;
      vertex = ends[0] === vertex ? ends[1] : ends[0];
      if (vertex === first) {
        data += 'Z';
        break;
      }
      data += `L${point(vertex)}`;
      const next = (topology.vertexEdges[vertex] ?? []).find(
        (candidate) => puzzle.loop[candidate] === 1 && !used.has(candidate),
      );
      if (next === undefined) break;
      current = next;
    }
  }
  return data;
}

function baseBlock(context: LayoutContext, puzzle: SlitherlinkPuzzle, g: Geometry): Block {
  const frame = g.frame;
  const elements: DocElement[] = [];
  const dots = symbolPath(context, {
    x: frame.left,
    y: frame.top,
    size: frame.side,
    viewBox: frame.side,
    data: dotsPath(puzzle, g),
    strokeWidth: 1,
    name: 'Dots',
  });
  elements.push({ ...dots, mode: 'fill' });
  puzzle.clues.forEach((clue, index) => {
    if (clue < 0) return;
    elements.push(
      cellText(context, {
        x: g.left + (index % puzzle.cols) * g.cell,
        y: g.top + Math.floor(index / puzzle.cols) * g.cell,
        cellWidth: g.cell,
        cellHeight: g.cell,
        text: String(clue),
        fontSize: Math.round(g.cell * 0.55),
        fontFamily: FONT_DISPLAY,
        fontStyle: 'bold',
      }),
    );
  });
  return { elements, height: g.gridHeight + 2 * MARGIN };
}

export function slitherlinkPuzzleBlock(context: LayoutContext, puzzle: SlitherlinkPuzzle): Block {
  return baseBlock(context, puzzle, geometry(context, puzzle));
}

/** Dots and clues with the loop drawn thick on top. */
export function slitherlinkAnswersBlock(context: LayoutContext, puzzle: SlitherlinkPuzzle): Block {
  const g = geometry(context, puzzle);
  const block = baseBlock(context, puzzle, g);
  const frame = g.frame;
  return {
    height: block.height,
    elements: [
      symbolPath(context, {
        x: frame.left,
        y: frame.top,
        size: frame.side,
        viewBox: frame.side,
        data: loopPath(puzzle, g),
        strokeWidth: LOOP_WIDTH,
        name: 'Loop',
      }),
      ...block.elements,
    ],
  };
}
