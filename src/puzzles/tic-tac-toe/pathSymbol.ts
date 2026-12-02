/**
 * Many lines, dots or glyph outlines as ONE symbol element, so a busy puzzle stays under the
 * 500-element limit. Coordinates are in dots, relative to the symbol's top-left corner; the
 * builder scales them when the symbol is larger than the schema's 1000-unit viewBox allows.
 * (Written for tic-tac-toe, also used by bingo, secret code, dots and boxes and battleship.)
 */
import type { SymbolElement } from '../../document/schema';
import type { KitContext } from '../layoutKit';

const MAX_VIEW_BOX = 1000;
const MAX_STROKE_UNITS = 10;
const MIN_STROKE_UNITS = 0.25;

interface Command {
  letter: 'M' | 'L' | 'Z' | 'A';
  values: number[];
}

function format(value: number): string {
  return String(Math.round(value * 1000) / 1000);
}

/** SVG path data in dots (absolute commands only). */
export class PathData {
  private readonly commands: Command[] = [];

  moveTo(x: number, y: number): this {
    this.commands.push({ letter: 'M', values: [x, y] });
    return this;
  }

  lineTo(x: number, y: number): this {
    this.commands.push({ letter: 'L', values: [x, y] });
    return this;
  }

  close(): this {
    this.commands.push({ letter: 'Z', values: [] });
    return this;
  }

  /** A circular arc from the current point to (x, y). */
  arcTo(r: number, large: boolean, sweep: boolean, x: number, y: number): this {
    this.commands.push({ letter: 'A', values: [r, r, 0, large ? 1 : 0, sweep ? 1 : 0, x, y] });
    return this;
  }

  /** A straight stroke from one point to another. */
  segment(x1: number, y1: number, x2: number, y2: number): this {
    return this.moveTo(x1, y1).lineTo(x2, y2);
  }

  polygon(points: readonly (readonly [number, number])[], closed = true): this {
    points.forEach(([x, y], index) => {
      if (index === 0) this.moveTo(x, y);
      else this.lineTo(x, y);
    });
    if (closed && points.length > 0) this.close();
    return this;
  }

  rect(x: number, y: number, width: number, height: number): this {
    return this.polygon([
      [x, y],
      [x + width, y],
      [x + width, y + height],
      [x, y + height],
    ]);
  }

  circle(cx: number, cy: number, r: number): this {
    this.commands.push({ letter: 'M', values: [cx - r, cy] });
    this.commands.push({ letter: 'A', values: [r, r, 0, 1, 0, cx + r, cy] });
    this.commands.push({ letter: 'A', values: [r, r, 0, 1, 0, cx - r, cy] });
    return this.close();
  }

  get isEmpty(): boolean {
    return this.commands.length === 0;
  }

  /** Path data scaled by `factor`; arcs keep their flags. */
  toString(factor = 1): string {
    return this.commands
      .map(({ letter, values }) => {
        if (letter === 'A') {
          const [rx = 0, ry = 0, rotation = 0, large = 0, sweep = 0, x = 0, y = 0] = values;
          return `A${format(rx * factor)} ${format(ry * factor)} ${String(rotation)} ${String(large)} ${String(sweep)} ${format(x * factor)} ${format(y * factor)}`;
        }
        return `${letter}${values.map((value) => format(value * factor)).join(' ')}`;
      })
      .join('');
  }
}

export interface PathSymbolSpec {
  x: number;
  y: number;
  /** The drawn area (the symbol is the square around it, so keep it tight). */
  width: number;
  height: number;
  path: PathData;
  mode: 'stroke' | 'fill';
  /** Stroke width in dots (stroke mode). */
  strokeWidth?: number;
  name?: string;
}

/** Splits long path data at command letters into strings the schema accepts. */
function splitData(data: string): string[] {
  const commands = data.match(/[A-Za-z][^A-Za-z]*/g) ?? [];
  const parts: string[] = [];
  let current = '';
  for (const command of commands) {
    if (current.length + command.length > 9_000 && current !== '') {
      parts.push(current);
      current = '';
    }
    current += command;
  }
  if (current !== '') parts.push(current);
  return parts;
}

export function pathSymbol(context: KitContext, spec: PathSymbolSpec): SymbolElement {
  const size = Math.max(1, Math.ceil(Math.max(spec.width, spec.height)));
  const viewBox = Math.min(MAX_VIEW_BOX, size);
  const factor = viewBox / size;
  const strokeDots = spec.strokeWidth ?? 2;
  const strokeUnits = Math.min(
    MAX_STROKE_UNITS,
    Math.max(MIN_STROKE_UNITS, spec.mode === 'stroke' ? strokeDots * factor : MIN_STROKE_UNITS),
  );
  const paths = splitData(spec.path.toString(factor));
  const [first, ...rest] = paths;
  if (first === undefined || paths.length > 64) throw new Error('Path data is empty or too long');
  return {
    rotation: 0,
    locked: false,
    hidden: false,
    type: 'symbol',
    id: context.newId(),
    name: spec.name ?? 'Drawing',
    x: spec.x,
    y: spec.y,
    source: 'puzzle:path',
    paths: [first, ...rest],
    viewBox,
    mode: spec.mode,
    strokeWidth: strokeUnits,
    ink: 'black',
    size,
  };
}

export interface LinesSpec {
  x: number;
  y: number;
  width: number;
  height: number;
  /** Offsets of vertical lines from `x`, each spanning the full height. */
  verticals: readonly number[];
  /** Offsets of horizontal lines from `y`, each spanning the full width. */
  horizontals: readonly number[];
  strokeWidth?: number;
  name?: string;
}

/** A set of full-width and full-height lines as one symbol. */
export function linesSymbol(context: KitContext, spec: LinesSpec): SymbolElement {
  const path = new PathData();
  for (const offset of spec.verticals) path.segment(offset, 0, offset, spec.height);
  for (const offset of spec.horizontals) path.segment(0, offset, spec.width, offset);
  return pathSymbol(context, {
    x: spec.x,
    y: spec.y,
    width: spec.width,
    height: spec.height,
    path,
    mode: 'stroke',
    strokeWidth: spec.strokeWidth,
    name: spec.name ?? 'Grid lines',
  });
}
