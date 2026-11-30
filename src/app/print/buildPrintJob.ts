import type { DocumentContent } from '../../document/schema';
import type { RenderDocumentToLayers } from '../../editor/api';
import {
  DEFAULT_DOTS_PER_MM,
  DEFAULT_PRINTABLE_WIDTH_DOTS,
  composeCopies,
  labelSizeDots,
  layoutCopies,
  mmToDots,
  printableBand,
} from '../../media/geometry';
import type { Calibration, LabelShape, MediaProfile } from '../../media/types';
import type { PrinterConnection } from '../../printer';
import type {
  OrientationOptions,
  PageLayers,
  PrintMode,
  Raster,
  RenderedPage,
} from '../../raster/types';

/** What the printer needs to know about its page: dots across and dots per millimetre. */
export interface PrintGeometry {
  printableWidthDots: number;
  dotsPerMm: number;
}

export const DEFAULT_GEOMETRY: PrintGeometry = {
  printableWidthDots: DEFAULT_PRINTABLE_WIDTH_DOTS,
  dotsPerMm: DEFAULT_DOTS_PER_MM,
};

/** The connected printer's geometry, or the MXW01's when none is connected. */
export function geometryFor(connection: PrinterConnection | null): PrintGeometry {
  if (connection === null) return DEFAULT_GEOMETRY;
  return {
    printableWidthDots: connection.capabilities.widthDots,
    dotsPerMm: connection.capabilities.dotsPerMm,
  };
}

/** The two steps the print screen needs from other packages; injected so they can be faked. */
export interface PrintPageDeps {
  renderLayers: RenderDocumentToLayers;
  renderPage: (
    layers: PageLayers,
    mode: PrintMode,
    orientation: OrientationOptions,
  ) => Promise<RenderedPage>;
}

export interface RenderPrintPageInput {
  content: DocumentContent;
  geometry: PrintGeometry;
  calibration: Calibration;
  mode: PrintMode;
  /** The printer feeds the strip the other way up (a setting). */
  rotate180: boolean;
  loadAsset: (assetId: string) => Promise<Blob>;
}

/** Renders one copy of the design into the printer's raster (banners are rotated to print). */
export async function renderPrintPage(
  input: RenderPrintPageInput,
  deps: PrintPageDeps,
): Promise<Raster> {
  const { content, geometry, calibration, mode, rotate180, loadAsset } = input;
  const layers = await deps.renderLayers(content, {
    printableWidthDots: geometry.printableWidthDots,
    dotsPerMm: geometry.dotsPerMm,
    calibration,
    loadAsset,
  });
  const rendered = await deps.renderPage(layers, mode, {
    rotate90: content.format.kind === 'banner',
    rotate180,
  });
  return rendered.raster;
}

/** Where one sticker sits on the composed raster, in dots, for the preview's outlines. */
export interface StickerOutline {
  x: number;
  y: number;
  width: number;
  height: number;
  shape: LabelShape;
  cornerRadius: number;
}

export interface PrintJob {
  /** All copies and gaps, ready for the printer. */
  raster: Raster;
  /** Paper to pull back before printing (a negative start offset), in dots. */
  retractDots: number;
  /** Distance from one copy to the next, in millimetres. */
  pitchMm: number;
  /** Sticker outlines for die-cut rolls; empty for continuous paper. */
  outlines: StickerOutline[];
}

/** Stacks the copies with the roll's gaps and calibration into the one raster that is printed. */
export function composePrintJob(
  page: Raster,
  profile: MediaProfile,
  calibration: Calibration,
  copies: number,
  dotsPerMm: number,
): PrintJob {
  const layout = layoutCopies(page.height, profile, calibration, copies, dotsPerMm);
  const label = labelSizeDots(profile, dotsPerMm);
  const band = printableBand(profile.widthMm, calibration, dotsPerMm, page.width);
  return {
    raster: composeCopies(page, layout),
    retractDots: layout.retractDots,
    pitchMm: (page.height + (profile.gapMm + calibration.pitchAdjustMm) * dotsPerMm) / dotsPerMm,
    outlines:
      profile.kind === 'die-cut'
        ? layout.copyStartsDots.map((start) => ({
            x: -band.leftDots,
            y: layout.leadingBlankDots + start,
            width: label.width,
            height: label.height,
            shape: profile.shape,
            cornerRadius: mmToDots(profile.cornerRadiusMm, dotsPerMm),
          }))
        : [],
  };
}
