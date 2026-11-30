/**
 * The calibration print: every label outline as it should land on the paper, so the user can
 * see how far the real stickers drift from it (start offset, pitch, side offset).
 */
import type { Raster } from '../raster/types';
import {
  DEFAULT_DOTS_PER_MM,
  DEFAULT_PRINTABLE_WIDTH_DOTS,
  labelSizeDots,
  layoutCopies,
  mmToDots,
  printableBand,
} from './geometry';
import type { LabelShape, MediaProfile } from './types';

const OUTLINE_DOTS = 2;
const CROSS_ARM_DOTS = 12;
const SHORT_TICK_DOTS = 10;
const LONG_TICK_DOTS = 24;
const LONG_TICK_EVERY_MM = 5;

interface Shape {
  kind: LabelShape;
  width: number;
  height: number;
  radius: number;
}

/** Whether the point (px, py), in label coordinates (origin top-left), is inside the shape. */
function inside(shape: Shape, px: number, py: number): boolean {
  const { width, height, radius, kind } = shape;
  if (width <= 0 || height <= 0 || px < 0 || py < 0 || px >= width || py >= height) return false;
  if (kind === 'circle') {
    const dx = (px + 0.5 - width / 2) / (width / 2);
    const dy = (py + 0.5 - height / 2) / (height / 2);
    return dx * dx + dy * dy <= 1;
  }
  if (kind === 'rounded' && radius > 0) {
    const cx = Math.min(Math.max(px + 0.5, radius), width - radius);
    const cy = Math.min(Math.max(py + 0.5, radius), height - radius);
    return (px + 0.5 - cx) ** 2 + (py + 0.5 - cy) ** 2 <= radius * radius;
  }
  return true;
}

function onOutline(shape: Shape, px: number, py: number): boolean {
  if (!inside(shape, px, py)) return false;
  const inset: Shape = {
    ...shape,
    width: shape.width - 2 * OUTLINE_DOTS,
    height: shape.height - 2 * OUTLINE_DOTS,
    radius: Math.max(0, shape.radius - OUTLINE_DOTS),
  };
  return !inside(inset, px - OUTLINE_DOTS, py - OUTLINE_DOTS);
}

/** 1 bit per dot, leftmost dot in the least significant bit, 1 = black. */
class DotCanvas {
  readonly width: number;
  readonly height: number;
  readonly bytesPerRow: number;
  readonly data: Uint8Array;

  constructor(width: number, height: number) {
    this.width = width;
    this.height = height;
    this.bytesPerRow = width / 8;
    this.data = new Uint8Array(this.bytesPerRow * height);
  }

  set(x: number, y: number): void {
    if (x < 0 || y < 0 || x >= this.width || y >= this.height) return;
    const index = y * this.bytesPerRow + (x >> 3);
    this.data[index] = (this.data[index] ?? 0) | (1 << (x & 7));
  }

  fillRect(x: number, y: number, width: number, height: number): void {
    for (let row = y; row < y + height; row++) {
      for (let col = x; col < x + width; col++) this.set(col, row);
    }
  }
}

export function renderCalibrationRaster(
  profile: MediaProfile,
  copies = 3,
  dotsPerMm = DEFAULT_DOTS_PER_MM,
  printableWidthDots = DEFAULT_PRINTABLE_WIDTH_DOTS,
): Raster {
  if (printableWidthDots % 8 !== 0) {
    throw new RangeError('The printable width must be a multiple of 8 dots.');
  }
  const { calibration } = profile;
  const label = labelSizeDots(profile, dotsPerMm);
  const band = printableBand(profile.widthMm, calibration, dotsPerMm, printableWidthDots);
  const layout = layoutCopies(label.height, profile, calibration, copies, dotsPerMm);
  const canvas = new DotCanvas(printableWidthDots, layout.totalDots);
  const shape: Shape = {
    kind: profile.shape,
    width: label.width,
    height: label.height,
    radius: mmToDots(profile.cornerRadiusMm, dotsPerMm),
  };

  for (const start of layout.copyStartsDots) {
    const top = layout.leadingBlankDots + start;
    for (let y = 0; y < label.height; y++) {
      for (let x = 0; x < printableWidthDots; x++) {
        if (onOutline(shape, x + band.leftDots, y)) canvas.set(x, top + y);
      }
    }
    const centreX = Math.floor(label.width / 2) - band.leftDots;
    const centreY = top + Math.floor(label.height / 2);
    canvas.fillRect(centreX - CROSS_ARM_DOTS, centreY, 2 * CROSS_ARM_DOTS, OUTLINE_DOTS);
    canvas.fillRect(centreX, centreY - CROSS_ARM_DOTS, OUTLINE_DOTS, 2 * CROSS_ARM_DOTS);
  }

  // A ruler along the band's left edge: a tick every millimetre, a long one every 5 mm.
  for (let mm = 0; mmToDots(mm, dotsPerMm) < layout.totalDots; mm++) {
    const long = mm % LONG_TICK_EVERY_MM === 0;
    canvas.fillRect(
      0,
      mmToDots(mm, dotsPerMm),
      long ? LONG_TICK_DOTS : SHORT_TICK_DOTS,
      long ? 2 : 1,
    );
  }

  return { mode: '1bpp', width: printableWidthDots, height: layout.totalDots, data: canvas.data };
}
