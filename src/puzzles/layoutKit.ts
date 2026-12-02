/**
 * Shared pure helpers that return document elements for puzzle kinds to build blocks with.
 * Sizes are in dots; positions are kept on whole or half dots so 1-bit lines stay crisp.
 */
import type {
  DocElement,
  LineElement,
  ShapeElement,
  SymbolElement,
  TextElement,
} from '../document/schema';
import { FONT_FAMILIES } from '../fonts/catalogue';
import type { Block } from './types';

/** Bold display face for headings and grid digits (precached, print rank 3). */
export const FONT_DISPLAY = FONT_FAMILIES.rubik;
/** Readable body face (precached, print rank 1). */
export const FONT_BODY = FONT_FAMILIES.inter;
/** Mono face for codes and letter grids (precached, print rank 14). */
export const FONT_MONO = FONT_FAMILIES.ibmPlexMono;

export const THIN_LINE = 2;
export const THICK_LINE = 4;

/** What the helpers need from the layout context. */
export interface KitContext {
  newId: () => string;
}

const BASE = { rotation: 0, locked: false, hidden: false } as const;

/** Rounds to a whole or half dot. */
export function snap(value: number): number {
  return Math.round(value * 2) / 2;
}

export interface TextSpec {
  x: number;
  y: number;
  width: number;
  text: string;
  fontSize: number;
  name?: string;
  fontFamily?: string;
  fontStyle?: TextElement['fontStyle'];
  align?: TextElement['align'];
  lineHeight?: number;
  letterSpacing?: number;
  fill?: TextElement['fill'];
  background?: TextElement['background'];
  padding?: number;
}

export function textElement(context: KitContext, spec: TextSpec): TextElement {
  return {
    ...BASE,
    type: 'text',
    id: context.newId(),
    name: spec.name ?? 'Text',
    x: spec.x,
    y: spec.y,
    text: spec.text,
    width: spec.width,
    fontSize: spec.fontSize,
    fontFamily: spec.fontFamily ?? FONT_BODY,
    fontStyle: spec.fontStyle ?? 'normal',
    underline: false,
    align: spec.align ?? 'left',
    lineHeight: spec.lineHeight ?? 1.2,
    letterSpacing: spec.letterSpacing ?? 0,
    fill: spec.fill ?? 'black',
    background: spec.background ?? null,
    padding: spec.padding ?? 0,
  };
}

export interface CellTextSpec {
  /** Top-left corner of the cell. */
  x: number;
  y: number;
  cellWidth: number;
  cellHeight: number;
  text: string;
  fontSize: number;
  fontFamily?: string;
  fontStyle?: TextElement['fontStyle'];
  fill?: TextElement['fill'];
  background?: TextElement['background'];
}

/** Text centred in a cell (one line, line height 1). */
export function cellText(context: KitContext, spec: CellTextSpec): TextElement {
  return textElement(context, {
    x: spec.x,
    y: snap(spec.y + (spec.cellHeight - spec.fontSize) / 2),
    width: spec.cellWidth,
    text: spec.text,
    fontSize: spec.fontSize,
    fontFamily: spec.fontFamily ?? FONT_DISPLAY,
    fontStyle: spec.fontStyle ?? 'bold',
    fill: spec.fill,
    background: spec.background,
    align: 'center',
    lineHeight: 1,
    name: 'Cell',
  });
}

export interface RectSpec {
  x: number;
  y: number;
  width: number;
  height: number;
  fill?: ShapeElement['fill'];
  stroke?: ShapeElement['stroke'];
  strokeWidth?: number;
  dashed?: boolean;
  name?: string;
}

/** A rectangle; the stroke is centred on its edge. Filled without a stroke by default when `fill` is given. */
export function rectElement(context: KitContext, spec: RectSpec): ShapeElement {
  const fill = spec.fill ?? null;
  return {
    ...BASE,
    type: 'shape',
    shape: 'rect',
    id: context.newId(),
    name: spec.name ?? 'Box',
    x: spec.x,
    y: spec.y,
    width: spec.width,
    height: spec.height,
    fill,
    stroke: spec.stroke === undefined ? (fill === null ? 'black' : null) : spec.stroke,
    strokeWidth: spec.strokeWidth ?? THICK_LINE,
    cornerRadius: 0,
    dashed: spec.dashed ?? false,
  };
}

export interface LineSpec {
  x1: number;
  y1: number;
  x2: number;
  y2: number;
  strokeWidth?: number;
  stroke?: LineElement['stroke'];
  dashed?: boolean;
  name?: string;
}

export function lineElement(context: KitContext, spec: LineSpec): LineElement {
  return {
    ...BASE,
    type: 'line',
    id: context.newId(),
    name: spec.name ?? 'Line',
    x: spec.x1,
    y: spec.y1,
    dx: spec.x2 - spec.x1,
    dy: spec.y2 - spec.y1,
    stroke: spec.stroke ?? 'black',
    strokeWidth: Math.max(1, spec.strokeWidth ?? THIN_LINE),
    dashed: spec.dashed ?? false,
    startArrow: false,
    endArrow: false,
  };
}

const MAX_PATH_CHARS = 10_000;
const MAX_PATH_STRINGS = 64;

/** Splits SVG path data at command letters into strings the document schema accepts. */
export function splitPathData(data: string): string[] {
  const commands = data.match(/[A-Za-z][^A-Za-z]*/g) ?? [];
  const strings: string[] = [];
  let current = '';
  for (const command of commands) {
    if (current.length + command.length > MAX_PATH_CHARS && current !== '') {
      strings.push(current);
      current = '';
    }
    current += command;
  }
  if (current !== '') strings.push(current);
  if (strings.length > MAX_PATH_STRINGS) throw new Error('Path data is too long for one symbol');
  return strings;
}

export interface SymbolPathSpec {
  x: number;
  y: number;
  /** Square side in dots. */
  size: number;
  /** The path coordinates run from 0 to `viewBox` on both axes. */
  viewBox: number;
  /** SVG path data; split across several strings when long. */
  data: string;
  /** In viewBox units (the schema allows 0.25 to 10). */
  strokeWidth: number;
  ink?: SymbolElement['ink'];
  name?: string;
}

/** An arbitrary stroked SVG path as one symbol element. */
export function symbolPath(context: KitContext, spec: SymbolPathSpec): SymbolElement {
  const [first, ...rest] = splitPathData(spec.data);
  if (first === undefined) throw new Error('Empty path data');
  return {
    ...BASE,
    type: 'symbol',
    id: context.newId(),
    name: spec.name ?? 'Drawing',
    x: spec.x,
    y: spec.y,
    source: 'puzzle:path',
    paths: [first, ...rest],
    viewBox: spec.viewBox,
    mode: 'stroke',
    strokeWidth: spec.strokeWidth,
    ink: spec.ink ?? 'black',
    size: spec.size,
  };
}

export interface GridSpec {
  /** Top-left corner of the grid; the border is centred on its edge. */
  x: number;
  y: number;
  columns: number;
  rows: number;
  cell: number;
  thin?: number;
  thick?: number;
  /** Also draw thick lines every n cells (e.g. 3 for sudoku). */
  thickEvery?: number;
}

/** A square-cell grid: thin inner lines, a thick outer border and optional thick lines every n cells. */
export function squareGrid(context: KitContext, spec: GridSpec): DocElement[] {
  const thin = spec.thin ?? THIN_LINE;
  const thick = spec.thick ?? THICK_LINE;
  const width = spec.columns * spec.cell;
  const height = spec.rows * spec.cell;
  const isThick = (index: number): boolean =>
    spec.thickEvery !== undefined && index % spec.thickEvery === 0;
  const elements: DocElement[] = [];
  const lines = (count: number, vertical: boolean, thicker: boolean): void => {
    for (let i = 1; i < count; i++) {
      if (isThick(i) !== thicker) continue;
      const offset = i * spec.cell;
      elements.push(
        vertical
          ? lineElement(context, {
              x1: spec.x + offset,
              y1: spec.y,
              x2: spec.x + offset,
              y2: spec.y + height,
              strokeWidth: thicker ? thick : thin,
              name: 'Grid line',
            })
          : lineElement(context, {
              x1: spec.x,
              y1: spec.y + offset,
              x2: spec.x + width,
              y2: spec.y + offset,
              strokeWidth: thicker ? thick : thin,
              name: 'Grid line',
            }),
      );
    }
  };
  lines(spec.columns, true, false);
  lines(spec.rows, false, false);
  lines(spec.columns, true, true);
  lines(spec.rows, false, true);
  elements.push(
    rectElement(context, {
      x: spec.x,
      y: spec.y,
      width,
      height,
      stroke: 'black',
      strokeWidth: thick,
      name: 'Grid border',
    }),
  );
  return elements;
}

/** The same block moved by (dx, dy). */
export function offsetBlock(block: Block, dx: number, dy: number): Block {
  return {
    height: block.height,
    elements: block.elements.map((element) => ({
      ...element,
      x: element.x + dx,
      y: element.y + dy,
    })),
  };
}

function scaleElement(element: DocElement, factor: number): DocElement {
  const x = snap(element.x * factor);
  const y = snap(element.y * factor);
  switch (element.type) {
    case 'text':
      return {
        ...element,
        x,
        y,
        width: snap(element.width * factor),
        fontSize: Math.max(4, snap(element.fontSize * factor)),
        letterSpacing: element.letterSpacing * factor,
        padding: snap(element.padding * factor),
      };
    case 'shape':
      return {
        ...element,
        x,
        y,
        width: snap(element.width * factor),
        height: snap(element.height * factor),
        strokeWidth:
          element.stroke === null ? 0 : Math.max(1, Math.round(element.strokeWidth * factor)),
        cornerRadius: snap(element.cornerRadius * factor),
      };
    case 'line':
      return {
        ...element,
        x,
        y,
        dx: snap(element.dx * factor),
        dy: snap(element.dy * factor),
        strokeWidth: Math.max(1, Math.round(element.strokeWidth * factor)),
      };
    case 'symbol': {
      const size = snap(element.size * factor);
      // Stroke widths are in viewBox units, so they shrink with the symbol; keep at least 1 dot.
      const minimum = element.viewBox / size;
      return {
        ...element,
        x,
        y,
        size,
        strokeWidth: Math.min(10, Math.max(element.strokeWidth, minimum)),
      };
    }
    case 'qr':
      return { ...element, x, y, size: snap(element.size * factor) };
    case 'image':
      return {
        ...element,
        x,
        y,
        width: snap(element.width * factor),
        height: snap(element.height * factor),
      };
  }
}

/** The block scaled about its top-left corner; lines never get thinner than 1 dot. */
export function scaleBlock(block: Block, factor: number): Block {
  return {
    height: Math.ceil(block.height * factor),
    elements: block.elements.map((element) => scaleElement(element, factor)),
  };
}

/** Blocks one under the other with `gap` dots between them. */
export function stackBlocks(blocks: readonly Block[], gap: number): Block {
  const elements: DocElement[] = [];
  let y = 0;
  blocks.forEach((block, index) => {
    if (index > 0) y += gap;
    elements.push(...offsetBlock(block, 0, y).elements);
    y += block.height;
  });
  return { elements, height: y };
}

/** Left and right edge of a block's elements (text boxes count with their full width). */
export function horizontalExtent(block: Block): { left: number; right: number } {
  let left = Infinity;
  let right = -Infinity;
  for (const element of block.elements) {
    let start = element.x;
    let end = element.x;
    switch (element.type) {
      case 'text':
        end = element.x + element.width;
        break;
      case 'shape':
      case 'image':
        end = element.x + element.width;
        break;
      case 'line':
        start = Math.min(element.x, element.x + element.dx);
        end = Math.max(element.x, element.x + element.dx);
        break;
      case 'symbol':
      case 'qr':
        end = element.x + element.size;
        break;
    }
    left = Math.min(left, start);
    right = Math.max(right, end);
  }
  return left === Infinity ? { left: 0, right: 0 } : { left, right };
}

/** Average glyph width as a share of the font size; deliberately a little wide so estimates err tall. */
const AVERAGE_GLYPH = 0.58;

/** Estimated height of wrapped text (the editor wraps at word boundaries inside `width`). */
export function estimateTextHeight(
  text: string,
  fontSize: number,
  width: number,
  lineHeight = 1.2,
  glyphWidth = AVERAGE_GLYPH,
): number {
  const perLine = Math.max(1, Math.floor(width / (fontSize * glyphWidth)));
  let lines = 0;
  for (const paragraph of text.split('\n')) {
    let length = 0;
    let paragraphLines = 1;
    for (const word of paragraph.split(' ')) {
      if (length === 0) length = word.length;
      else if (length + 1 + word.length <= perLine) length += 1 + word.length;
      else {
        paragraphLines += 1;
        length = word.length;
      }
      while (length > perLine) {
        paragraphLines += 1;
        length -= perLine;
      }
    }
    lines += paragraphLines;
  }
  return Math.ceil(lines * fontSize * lineHeight);
}
