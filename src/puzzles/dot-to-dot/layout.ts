import type { DocElement, ShapeElement } from '../../document/schema';
import { FONT_DISPLAY, snap, textElement } from '../layoutKit';
import { PathData, pathSymbol } from '../tic-tac-toe/pathSymbol';
import type { Block, LayoutContext } from '../types';
import { DOT_COUNTS, pickDots, type DotAmount } from './dots';
import type { DotPicture, PicturePoint } from './picture';

/** Room around the picture for numbers that sit outside it. */
const MARGIN = 24;
const DOT_DIAMETER = 8;
const DETAIL_STROKE = 3;
const ANSWER_STROKE = 3;
const GAP = 3;
/** Closest two dots may be along the outline, so two-digit numbers fit between neighbours. */
const MIN_SPACING = 22;
/** Preferred number size per amount; smaller sizes are tried when the numbers do not fit. */
const FONT_SIZES: Record<DotAmount, readonly number[]> = {
  few: [24, 22, 20, 18, 16],
  some: [20, 18, 16],
  many: [18, 16, 14],
};
const DIGIT_WIDTH = 0.62;

export interface Rect {
  x: number;
  y: number;
  width: number;
  height: number;
}

export interface DotLabel {
  text: string;
  box: Rect;
  fontSize: number;
}

export interface DotGeometry {
  width: number;
  height: number;
  /** Dot centres in order (dot 1 first). */
  dots: { x: number; y: number }[];
  dotDiameter: number;
  labels: DotLabel[];
  /** Detail strokes in block coordinates. */
  details: { x: number; y: number }[][];
  /** The picture's square in block coordinates. */
  square: { x: number; y: number; size: number };
}

interface Vector {
  x: number;
  y: number;
}

function intersects(a: Rect, b: Rect, inflate = 0): boolean {
  return (
    a.x - inflate < b.x + b.width &&
    b.x - inflate < a.x + a.width &&
    a.y - inflate < b.y + b.height &&
    b.y - inflate < a.y + a.height
  );
}

/** Whether a disc of `radius` around (cx, cy) touches the rectangle. */
export function discTouchesRect(cx: number, cy: number, radius: number, box: Rect): boolean {
  const nearestX = Math.max(box.x, Math.min(cx, box.x + box.width));
  const nearestY = Math.max(box.y, Math.min(cy, box.y + box.height));
  return Math.hypot(cx - nearestX, cy - nearestY) < radius;
}

function textBox(text: string, fontSize: number): { width: number; height: number } {
  return { width: Math.ceil(text.length * fontSize * DIGIT_WIDTH) + 2, height: fontSize };
}

/** Samples a polyline every few dots so number boxes can be tested against it. */
function densify(points: readonly Vector[], step: number): Vector[] {
  const result: Vector[] = [];
  points.forEach((point, index) => {
    result.push(point);
    const next = points[index + 1];
    if (next === undefined) return;
    const distance = Math.hypot(next.x - point.x, next.y - point.y);
    const pieces = Math.floor(distance / step);
    for (let k = 1; k <= pieces; k++) {
      result.push({
        x: point.x + ((next.x - point.x) * k) / (pieces + 1),
        y: point.y + ((next.y - point.y) * k) / (pieces + 1),
      });
    }
  });
  return result;
}

/** The direction pointing out of the (clockwise) outline at dot `index`. */
function outward(dots: readonly Vector[], index: number): Vector {
  const count = dots.length;
  const previous = dots[(index + count - 1) % count];
  const current = dots[index];
  const next = dots[(index + 1) % count];
  if (previous === undefined || current === undefined || next === undefined) return { x: 0, y: -1 };
  const n1 = { x: current.y - previous.y, y: -(current.x - previous.x) };
  const n2 = { x: next.y - current.y, y: -(next.x - current.x) };
  const l1 = Math.hypot(n1.x, n1.y) || 1;
  const l2 = Math.hypot(n2.x, n2.y) || 1;
  const sum = { x: n1.x / l1 + n2.x / l2, y: n1.y / l1 + n2.y / l2 };
  const length = Math.hypot(sum.x, sum.y);
  return length < 1e-6 ? { x: n1.x / l1, y: n1.y / l1 } : { x: sum.x / length, y: sum.y / length };
}

const ROTATIONS = [0, 1, -1, 2, -2, 3, -3, 4, -4, 5, -5, 6, -6, 7, -7, 8].map(
  (step) => (step * Math.PI) / 8,
);
const GAP_MULTIPLIERS = [1, 1.7, 2.6];

function placeLabels(
  dots: readonly Vector[],
  obstacles: readonly Vector[],
  fontSize: number,
  width: number,
  height: number,
): DotLabel[] | null {
  const radius = DOT_DIAMETER / 2;
  const placed: DotLabel[] = [];
  for (let index = 0; index < dots.length; index++) {
    const dot = dots[index];
    if (dot === undefined) return null;
    const text = String(index + 1);
    const size = textBox(text, fontSize);
    const normal = outward(dots, index);
    let chosen: Rect | null = null;
    search: for (const multiplier of GAP_MULTIPLIERS) {
      for (const rotation of ROTATIONS) {
        const cos = Math.cos(rotation);
        const sin = Math.sin(rotation);
        const direction = {
          x: normal.x * cos - normal.y * sin,
          y: normal.x * sin + normal.y * cos,
        };
        const distance =
          radius +
          GAP * multiplier +
          Math.abs(direction.x) * (size.width / 2) +
          Math.abs(direction.y) * (size.height / 2);
        const box: Rect = {
          x: snap(dot.x + direction.x * distance - size.width / 2),
          y: snap(dot.y + direction.y * distance - size.height / 2),
          width: size.width,
          height: size.height,
        };
        if (box.x < 0 || box.y < 0 || box.x + box.width > width || box.y + box.height > height) {
          continue;
        }
        if (dots.some((other) => discTouchesRect(other.x, other.y, radius + 2, box))) continue;
        if (placed.some((label) => intersects(label.box, box, 2))) continue;
        if (obstacles.some((point) => discTouchesRect(point.x, point.y, 2, box))) continue;
        chosen = box;
        break search;
      }
    }
    if (chosen === null) return null;
    placed.push({ text, box: chosen, fontSize });
  }
  return placed;
}

function outlineLength(picture: DotPicture): number {
  return picture.outline.reduce((sum, point, index) => {
    const next = picture.outline[(index + 1) % picture.outline.length];
    return next === undefined ? sum : sum + Math.hypot(next[0] - point[0], next[1] - point[1]);
  }, 0);
}

/** The wanted number of dots, fewer when the outline is too short to keep them {@link MIN_SPACING} apart. */
export function dotCount(picture: DotPicture, amount: DotAmount, side: number): number {
  return Math.min(DOT_COUNTS[amount], Math.floor((outlineLength(picture) * side) / MIN_SPACING));
}

/** All positions of a picture at a dot amount; pure and independent of the random sequence. */
export function dotGeometry(
  picture: DotPicture,
  amount: DotAmount,
  contextWidth: number,
): DotGeometry {
  const side = contextWidth - 2 * MARGIN;
  const all: PicturePoint[] = [...picture.outline, ...picture.details.flat()];
  const minY = Math.min(...all.map((p) => p[1]));
  const maxY = Math.max(...all.map((p) => p[1]));
  const height = Math.ceil((maxY - minY) * side) + 2 * MARGIN;
  const squareX = MARGIN;
  const squareY = MARGIN - minY * side;
  const toBlock = (p: PicturePoint): Vector => ({
    x: snap(squareX + p[0] * side),
    y: snap(squareY + p[1] * side),
  });
  const details = picture.details.map((stroke) => stroke.map(toBlock));
  const obstacles = details.flatMap((stroke) => densify(stroke, 3));
  // Try the wanted number of dots; where the numbers cannot all be placed, take a few dots fewer.
  let dots: Vector[] = [];
  let labels: DotLabel[] | null = null;
  for (let count = dotCount(picture, amount, side); count >= 6 && labels === null; count -= 2) {
    dots = pickDots(picture.outline, count).map(toBlock);
    for (const fontSize of FONT_SIZES[amount]) {
      labels = placeLabels(dots, obstacles, fontSize, contextWidth, height);
      if (labels !== null) break;
    }
  }
  if (labels === null) {
    // Cannot happen for the shipped pictures (tests check them all); fall back to numbers beside the dots.
    const fontSize = FONT_SIZES[amount].at(-1) ?? 14;
    labels = dots.map((dot, index) => {
      const text = String(index + 1);
      const size = textBox(text, fontSize);
      return {
        text,
        fontSize,
        box: { x: snap(dot.x + DOT_DIAMETER), y: snap(dot.y - size.height / 2), ...size },
      };
    });
  }
  return {
    width: contextWidth,
    height,
    dots,
    dotDiameter: DOT_DIAMETER,
    labels,
    details,
    square: { x: squareX, y: squareY, size: side },
  };
}

function dotElement(context: LayoutContext, x: number, y: number, diameter: number): ShapeElement {
  return {
    rotation: 0,
    locked: false,
    hidden: false,
    type: 'shape',
    shape: 'ellipse',
    id: context.newId(),
    name: 'Dot',
    x: snap(x - diameter / 2),
    y: snap(y - diameter / 2),
    width: diameter,
    height: diameter,
    fill: 'black',
    stroke: null,
    strokeWidth: 0,
    cornerRadius: 0,
    dashed: false,
  };
}

/** The detail strokes as one symbol (coordinates relative to the whole block). */
function detailsSymbol(context: LayoutContext, geometry: DotGeometry): DocElement[] {
  if (geometry.details.length === 0) return [];
  const path = new PathData();
  for (const stroke of geometry.details) {
    path.polygon(
      stroke.map((p): [number, number] => [p.x, p.y]),
      false,
    );
  }
  return [
    pathSymbol(context, {
      x: 0,
      y: 0,
      width: geometry.width,
      height: geometry.height,
      path,
      mode: 'stroke',
      strokeWidth: DETAIL_STROKE,
      name: 'Picture detail',
    }),
  ];
}

export function dotToDotPuzzleBlock(context: LayoutContext, geometry: DotGeometry): Block {
  const elements: DocElement[] = [];
  elements.push(...detailsSymbol(context, geometry));
  for (const dot of geometry.dots) {
    elements.push(dotElement(context, dot.x, dot.y, geometry.dotDiameter));
  }
  for (const label of geometry.labels) {
    elements.push(
      textElement(context, {
        x: label.box.x,
        y: label.box.y,
        width: label.box.width,
        text: label.text,
        fontSize: label.fontSize,
        fontFamily: FONT_DISPLAY,
        fontStyle: 'bold',
        align: 'center',
        lineHeight: 1,
        name: 'Number',
      }),
    );
  }
  return { elements, height: geometry.height };
}

/** The finished picture: the outline joined through every dot, with the details. */
export function dotToDotAnswersBlock(context: LayoutContext, geometry: DotGeometry): Block {
  const elements: DocElement[] = [];
  const path = new PathData();
  path.polygon(
    geometry.dots.map((p): [number, number] => [p.x, p.y]),
    true,
  );
  for (const stroke of geometry.details) {
    path.polygon(
      stroke.map((p): [number, number] => [p.x, p.y]),
      false,
    );
  }
  elements.push(
    pathSymbol(context, {
      x: 0,
      y: 0,
      width: geometry.width,
      height: geometry.height,
      path,
      mode: 'stroke',
      strokeWidth: ANSWER_STROKE,
      name: 'Finished picture',
    }),
  );
  for (const dot of geometry.dots) {
    elements.push(dotElement(context, dot.x, dot.y, geometry.dotDiameter));
  }
  return { elements, height: geometry.height };
}
