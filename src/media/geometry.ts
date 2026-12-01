/**
 * Pure paper geometry. Everything that depends on the printer takes `dotsPerMm` and
 * `printableWidthDots` as parameters; the defaults are the MXW01's and live only here.
 */
import type { DocFormat } from '../document/schema';
import type { Raster } from '../raster/types';
import type { Calibration, CopyLayout, MediaProfile, PrintableBand } from './types';

export const DEFAULT_DOTS_PER_MM = 8;
export const DEFAULT_PRINTABLE_WIDTH_DOTS = 384;

export interface SizeDots {
  width: number;
  height: number;
}

export function mmToDots(mm: number, dotsPerMm = DEFAULT_DOTS_PER_MM): number {
  return Math.round(mm * dotsPerMm);
}

export function dotsToMm(dots: number, dotsPerMm = DEFAULT_DOTS_PER_MM): number {
  return dots / dotsPerMm;
}

/** Size of a label in dots: a media profile or a label format snapshot. */
export function labelSizeDots(
  label: Pick<MediaProfile, 'widthMm' | 'heightMm'>,
  dotsPerMm = DEFAULT_DOTS_PER_MM,
): SizeDots {
  return { width: mmToDots(label.widthMm, dotsPerMm), height: mmToDots(label.heightMm, dotsPerMm) };
}

/**
 * The printable band on a label: centred on the label and moved by the calibration's side
 * offset (positive = right). On a label narrower than the band, `leftDots` is negative.
 */
export function printableBand(
  labelWidthMm: number,
  calibration: Calibration,
  dotsPerMm = DEFAULT_DOTS_PER_MM,
  printableWidthDots = DEFAULT_PRINTABLE_WIDTH_DOTS,
): PrintableBand {
  const labelWidthDots = mmToDots(labelWidthMm, dotsPerMm);
  const centred = (labelWidthDots - printableWidthDots) / 2;
  return {
    leftDots: Math.round(centred + calibration.sideOffsetMm * dotsPerMm),
    widthDots: printableWidthDots,
  };
}

/** How to copy the band out of a label-wide image: where to read and where to write. */
export interface BandCrop {
  /** First column read from the label-wide image. */
  sourceX: number;
  /** Column in the band-wide image where it is written (> 0 when the label is narrower). */
  destX: number;
  /** Number of columns copied. 0 when the band does not overlap the label at all. */
  width: number;
}

/** The columns the editor copies from a label-wide image into the band-wide print image. */
export function extractPrintableBand(labelWidthDots: number, band: PrintableBand): BandCrop {
  const sourceX = Math.max(0, band.leftDots);
  const destX = Math.max(0, -band.leftDots);
  const end = Math.min(labelWidthDots, band.leftDots + band.widthDots);
  return { sourceX, destX, width: Math.max(0, end - sourceX) };
}

/**
 * Where each copy of a label starts. The pitch is height + gap + pitch adjustment. It is
 * kept in exact dots and rounded per copy, so a fractional pitch does not drift.
 */
export function layoutCopies(
  labelHeightDots: number,
  profile: Pick<MediaProfile, 'gapMm'>,
  calibration: Calibration,
  copies: number,
  dotsPerMm = DEFAULT_DOTS_PER_MM,
): CopyLayout {
  const pitch = Math.max(
    1,
    labelHeightDots + (profile.gapMm + calibration.pitchAdjustMm) * dotsPerMm,
  );
  const startOffsetDots = mmToDots(Math.abs(calibration.startOffsetMm), dotsPerMm);
  const copyStartsDots = Array.from({ length: copies }, (_, index) => Math.round(index * pitch));
  const leadingBlankDots = calibration.startOffsetMm > 0 ? startOffsetDots : 0;
  return {
    leadingBlankDots,
    retractDots: calibration.startOffsetMm < 0 ? startOffsetDots : 0,
    copyStartsDots,
    totalDots: leadingBlankDots + Math.round(copies * pitch),
  };
}

/**
 * Stacks the page `layout.copyStartsDots.length` times, after the leading blank rows, with
 * blank rows elsewhere. Works for both modes because a blank row is all zero bytes in both.
 * If copies overlap (a pitch shorter than the page), the later copy wins.
 */
export function composeCopies(page: Raster, layout: CopyLayout): Raster {
  const bytesPerRow = page.data.length / page.height;
  const data = new Uint8Array(layout.totalDots * bytesPerRow);
  for (const start of layout.copyStartsDots) {
    const top = layout.leadingBlankDots + start;
    const rows = Math.min(page.height, layout.totalDots - top);
    if (rows > 0) data.set(page.data.subarray(0, rows * bytesPerRow), top * bytesPerRow);
  }
  return { mode: page.mode, width: page.width, height: layout.totalDots, data };
}

/** The label format a design for this media is saved with. */
export function formatForProfile(profile: MediaProfile): DocFormat {
  return {
    kind: 'label',
    mediaProfileId: profile.id,
    widthMm: profile.widthMm,
    heightMm: profile.heightMm,
    shape: profile.shape,
    cornerRadiusMm: profile.cornerRadiusMm,
  };
}

/** Page size in dots, per the format table at the top of `document/schema.ts`. */
export function pageSizeDots(
  format: DocFormat,
  printableWidthDots = DEFAULT_PRINTABLE_WIDTH_DOTS,
  dotsPerMm = DEFAULT_DOTS_PER_MM,
): SizeDots {
  switch (format.kind) {
    case 'strip':
      return { width: printableWidthDots, height: format.lengthDots };
    case 'banner':
      return { width: format.lengthDots, height: printableWidthDots };
    case 'label':
      return labelSizeDots(format, dotsPerMm);
  }
}

/**
 * Width in dots of the paper edge on each side of the printable area (0 when the paper is no
 * wider than that area).
 */
export function paperEdgeDots(
  paperWidthMm: number,
  dotsPerMm = DEFAULT_DOTS_PER_MM,
  printableWidthDots = DEFAULT_PRINTABLE_WIDTH_DOTS,
): number {
  return Math.max(0, (paperWidthMm * dotsPerMm - printableWidthDots) / 2);
}
