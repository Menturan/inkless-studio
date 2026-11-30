/**
 * Contract for the raster pipeline: everything between "pixels rendered by the editor" and
 * "bytes the printer understands". Pure data in, pure data out, so it can run in a Web Worker
 * (`RasterService` is exposed through comlink) and be golden-tested in Node.
 *
 * Conventions:
 * - Grey values are 0 = black … 255 = white (like canvas luminance).
 * - In a `Bitmap`, 1 = black dot, 0 = paper.
 * - Width is always in printer dots (the MXW01 is 384 dots wide, 8 dots per mm).
 */

/** How the printer receives a job: 1 bit per dot, or 16 grey levels (4 bits per dot). */
export type PrintMode = '1bpp' | '4bpp';

/** Algorithms for turning grey into black and white. Error diffusion comes from image-q. */
export const DITHER_ALGORITHMS = [
  'threshold',
  'floyd-steinberg',
  'atkinson',
  'stucki',
  'jarvis',
  'sierra',
  'bayer4',
  'bayer8',
  'halftone',
] as const;
export type DitherAlgorithm = (typeof DITHER_ALGORITHMS)[number];

/** RGBA pixels as produced by `CanvasRenderingContext2D.getImageData` (transferable). */
export interface RgbaImage {
  width: number;
  height: number;
  /** Length is `width * height * 4`. Fully transparent pixels count as paper. */
  data: Uint8ClampedArray;
}

/** One grey channel, 0 = black … 255 = white. */
export interface GrayImage {
  width: number;
  height: number;
  /** Length is `width * height`. */
  data: Uint8ClampedArray;
}

/** Unpacked black-and-white dots, one byte per dot: 1 = black, 0 = paper. */
export interface Bitmap {
  width: number;
  height: number;
  /** Length is `width * height`. */
  data: Uint8Array;
}

/**
 * Tonal adjustments applied to an image before dithering, in this order:
 * brightness → contrast → gamma → sharpen → invert. The neutral values change nothing.
 */
export interface ImageAdjustments {
  /** -1 … 1, neutral 0. Adds `brightness * 255`. */
  brightness: number;
  /** -1 … 1, neutral 0. Scales around mid-grey. */
  contrast: number;
  /** 0.2 … 5, neutral 1. Values above 1 lighten mid-tones. */
  gamma: number;
  /** 0 … 1, neutral 0. Unsharp-mask strength. */
  sharpen: number;
  invert: boolean;
}

export const NEUTRAL_ADJUSTMENTS: ImageAdjustments = {
  brightness: 0,
  contrast: 0,
  gamma: 1,
  sharpen: 0,
  invert: false,
};

/** How one image element becomes dots. */
export interface ImageTreatment {
  adjustments: ImageAdjustments;
  dither: DitherAlgorithm;
  /** 0 … 255, used by `threshold` (and as the cut-off for `halftone`). Default 128. */
  threshold: number;
}

/**
 * What the editor hands the pipeline for one page. Every layer is already placed, scaled and
 * rotated at final size (1 canvas pixel = 1 printer dot) and has the page's exact size.
 *
 * - Each image element gets its own layer so it can have its own treatment.
 * - All text, QR codes, shapes and lines share `vectorLayer`; it is thresholded at 50 %
 *   (sharp text), never dithered.
 * - `mask` (optional) marks where ink may land, e.g. the inside of a round sticker:
 *   alpha 0 = outside, anything else = inside. Dots outside are cleared.
 * Layers are combined with OR: black wins.
 */
export interface PageLayers {
  width: number;
  height: number;
  imageLayers: { rgba: RgbaImage; treatment: ImageTreatment }[];
  vectorLayer: RgbaImage;
  mask?: RgbaImage;
}

/** Turn the page into the printer's orientation before packing. */
export interface OrientationOptions {
  /** Banners are designed landscape and printed along the strip: rotate 90° clockwise. */
  rotate90: boolean;
  /** Some printers feed the strip the other way up; a user setting. */
  rotate180: boolean;
}

/**
 * Packed rows ready for the printer, top row first.
 * - `1bpp`: `width / 8` bytes per row, leftmost dot in the **least** significant bit, 1 = black.
 * - `4bpp`: `width / 2` bytes per row, leftmost dot in the **high** nibble, 15 = black.
 */
export interface Raster {
  mode: PrintMode;
  width: number;
  height: number;
  data: Uint8Array;
}

/** Result of rendering a page: what the preview shows is exactly what gets printed. */
export interface RenderedPage {
  raster: Raster;
  /** The same dots as RGBA (black on white) for drawing the preview. */
  preview: RgbaImage;
}

/**
 * The worker API (comlink). All methods are pure; inputs may be transferred.
 */
export interface RasterService {
  /** Luminance of RGBA, transparent = white. */
  toGray(rgba: RgbaImage): GrayImage;
  adjust(gray: GrayImage, adjustments: ImageAdjustments): GrayImage;
  dither(gray: GrayImage, algorithm: DitherAlgorithm, threshold: number): Bitmap;
  /** Full page: per-layer treatment, 50 % threshold for vectors, mask, OR, orientation, packing. */
  renderPage(layers: PageLayers, mode: PrintMode, orientation: OrientationOptions): RenderedPage;
  /** Preview of one image element alone (editor's live preview while adjusting). */
  previewImage(rgba: RgbaImage, treatment: ImageTreatment): RgbaImage;
}
