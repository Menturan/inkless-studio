import { PathData } from '../tic-tac-toe/pathSymbol';

/** Two paths a glyph can draw into: outlines are stroked, solid parts are filled. */
export interface GlyphPaths {
  stroke: PathData;
  fill: PathData;
}

const BASES = [
  'circle',
  'square',
  'triangle',
  'triangle-down',
  'diamond',
  'pentagon',
  'hexagon',
  'star',
  'cross',
  'dome',
] as const;
type Base = (typeof BASES)[number];
/** Hollow, solid, hollow with a dot in the middle. */
const VARIANTS = 3;
export const SHAPE_GLYPH_COUNT = BASES.length * VARIANTS;

type Point = [number, number];

function regular(cx: number, cy: number, r: number, sides: number, startDegrees: number): Point[] {
  return Array.from({ length: sides }, (_, i) => {
    const angle = ((startDegrees + (360 * i) / sides) * Math.PI) / 180;
    return [cx + r * Math.cos(angle), cy + r * Math.sin(angle)];
  });
}

function starPoints(cx: number, cy: number, r: number): Point[] {
  return Array.from({ length: 10 }, (_, i) => {
    const angle = ((-90 + 36 * i) * Math.PI) / 180;
    const radius = i % 2 === 0 ? r : r * 0.42;
    return [cx + radius * Math.cos(angle), cy + radius * Math.sin(angle)];
  });
}

function crossPoints(cx: number, cy: number, r: number): Point[] {
  const w = r * 0.34;
  return [
    [cx - w, cy - r],
    [cx + w, cy - r],
    [cx + w, cy - w],
    [cx + r, cy - w],
    [cx + r, cy + w],
    [cx + w, cy + w],
    [cx + w, cy + r],
    [cx - w, cy + r],
    [cx - w, cy + w],
    [cx - r, cy + w],
    [cx - r, cy - w],
    [cx - w, cy - w],
  ];
}

/** Adds the outline of a base shape to `path` (centre cx, cy; size r). */
function outline(path: PathData, base: Base, cx: number, cy: number, r: number): void {
  switch (base) {
    case 'circle':
      path.circle(cx, cy, r);
      return;
    case 'square':
      path.rect(cx - r * 0.85, cy - r * 0.85, r * 1.7, r * 1.7);
      return;
    case 'triangle':
      path.polygon([
        [cx, cy - r],
        [cx + r * 1.02, cy + r * 0.72],
        [cx - r * 1.02, cy + r * 0.72],
      ]);
      return;
    case 'triangle-down':
      path.polygon([
        [cx, cy + r],
        [cx + r * 1.02, cy - r * 0.72],
        [cx - r * 1.02, cy - r * 0.72],
      ]);
      return;
    case 'diamond':
      path.polygon([
        [cx, cy - r],
        [cx + r * 0.78, cy],
        [cx, cy + r],
        [cx - r * 0.78, cy],
      ]);
      return;
    case 'pentagon':
      path.polygon(regular(cx, cy, r, 5, -90));
      return;
    case 'hexagon':
      path.polygon(regular(cx, cy, r, 6, 0));
      return;
    case 'star':
      path.polygon(starPoints(cx, cy, r * 1.05));
      return;
    case 'cross':
      path.polygon(crossPoints(cx, cy, r));
      return;
    case 'dome':
      path
        .moveTo(cx - r, cy + r * 0.55)
        .arcTo(r, false, true, cx + r, cy + r * 0.55)
        .close();
      return;
  }
}

/** One of the `SHAPE_GLYPH_COUNT` distinct geometric glyphs, centred at (cx, cy) with size r. */
export function addShapeGlyph(
  paths: GlyphPaths,
  index: number,
  cx: number,
  cy: number,
  r: number,
): void {
  const base = BASES[Math.floor(index / VARIANTS) % BASES.length] ?? 'circle';
  const variant = index % VARIANTS;
  if (variant === 1) {
    outline(paths.fill, base, cx, cy, r);
    return;
  }
  outline(paths.stroke, base, cx, cy, r);
  if (variant === 2) paths.fill.circle(cx, cy, Math.max(2.5, r * 0.26));
}

/** Morse code for the Latin letters plus Å, Ä and Ö. */
export const MORSE: Record<string, string> = {
  A: '.-',
  B: '-...',
  C: '-.-.',
  D: '-..',
  E: '.',
  F: '..-.',
  G: '--.',
  H: '....',
  I: '..',
  J: '.---',
  K: '-.-',
  L: '.-..',
  M: '--',
  N: '-.',
  O: '---',
  P: '.--.',
  Q: '--.-',
  R: '.-.',
  S: '...',
  T: '-',
  U: '..-',
  V: '...-',
  W: '.--',
  X: '-..-',
  Y: '-.--',
  Z: '--..',
  Å: '.--.-',
  Ä: '.-.-',
  Ö: '---.',
};

export interface MorseSize {
  dot: number;
  dash: number;
  gap: number;
  thickness: number;
}

/** Width of a letter's morse symbols. */
export function morseWidth(code: string, size: MorseSize): number {
  let width = 0;
  for (const mark of code) width += mark === '.' ? size.dot : size.dash;
  return width + Math.max(0, code.length - 1) * size.gap;
}

/** Morse marks as filled rectangles, centred on (cx, cy) horizontally and vertically. */
export function addMorseGlyph(
  paths: GlyphPaths,
  code: string,
  cx: number,
  cy: number,
  size: MorseSize,
): void {
  let x = cx - morseWidth(code, size) / 2;
  const y = cy - size.thickness / 2;
  for (const mark of code) {
    const length = mark === '.' ? size.dot : size.dash;
    paths.fill.rect(x, y, length, size.thickness);
    x += length + size.gap;
  }
}
