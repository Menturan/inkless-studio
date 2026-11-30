import { imageLayerDots, imageLayerLevels } from './layer';
import { rotate180Bitmap, rotate90Bitmap } from './orientation';
import { pack1bpp, pack4bpp } from './pack';
import { MAX_LEVEL, type LevelImage } from './quantize';
import { classifyVectorInk, INK_BLACK, INK_WHITE } from './vector';
import type { OrientationOptions, PageLayers, PrintMode, RenderedPage, RgbaImage } from './types';

function assertSize(layer: RgbaImage, width: number, height: number, name: string): void {
  if (layer.width !== width || layer.height !== height) {
    throw new RangeError(
      `${name} is ${String(layer.width)}×${String(layer.height)}, expected the page size ${String(width)}×${String(height)}`,
    );
  }
}

/**
 * Renders a page. Pixel values are 0 / 1 (1bpp, 1 = black) or 0 … 15 (4bpp, 15 = black).
 *
 * final = (images OR vector black) AND NOT vector white, then the mask clears outside dots.
 * - Image layers: grey → adjust → dither (1bpp) or quantize to 16 levels (4bpp, no dithering).
 * - Vector layer: black ink is always full black (0 / 15), white ink clears what is beneath it
 *   (see `classifyVectorInk`). Because images are separate layers, "white" only has an effect
 *   because it clears image dots; it never paints anything on its own.
 * - Mask: dots where the mask alpha is 0 are cleared.
 * - Orientation: rotate 90° clockwise first, then 180°. Then pack.
 */
export function renderPage(
  layers: PageLayers,
  mode: PrintMode,
  orientation: OrientationOptions,
): RenderedPage {
  const { width, height } = layers;
  assertSize(layers.vectorLayer, width, height, 'vectorLayer');
  if (layers.mask) assertSize(layers.mask, width, height, 'mask');

  const full = mode === '4bpp' ? MAX_LEVEL : 1;
  const dots = new Uint8Array(width * height);

  for (const [index, layer] of layers.imageLayers.entries()) {
    assertSize(layer.rgba, width, height, `imageLayers[${String(index)}]`);
    const layerDots =
      mode === '4bpp'
        ? imageLayerLevels(layer.rgba, layer.treatment)
        : imageLayerDots(layer.rgba, layer.treatment);
    for (let p = 0; p < dots.length; p++) {
      const value = layerDots.data[p] ?? 0;
      if (value > (dots[p] ?? 0)) dots[p] = value;
    }
  }

  const ink = classifyVectorInk(layers.vectorLayer);
  for (let p = 0; p < dots.length; p++) {
    const kind = ink[p];
    if (kind === INK_BLACK) dots[p] = full;
    else if (kind === INK_WHITE) dots[p] = 0;
  }

  if (layers.mask) {
    for (let p = 0; p < dots.length; p++) {
      if (layers.mask.data[p * 4 + 3] === 0) dots[p] = 0;
    }
  }

  let page: LevelImage = { width, height, data: dots };
  if (orientation.rotate90) page = rotate90Bitmap(page);
  if (orientation.rotate180) page = rotate180Bitmap(page);

  const data = mode === '4bpp' ? pack4bpp(page) : pack1bpp(page);
  return {
    raster: { mode, width: page.width, height: page.height, data },
    preview: dotsToRgba(page, mode),
  };
}

/** Draws dots (1bpp) or grey levels (4bpp) as opaque black-on-white RGBA. */
export function dotsToRgba(image: LevelImage, mode: PrintMode): RgbaImage {
  const { width, height, data } = image;
  const out = new Uint8ClampedArray(width * height * 4);
  for (let p = 0, i = 0; p < data.length; p++, i += 4) {
    const value = data[p] ?? 0;
    const grey = mode === '4bpp' ? 255 - value * 17 : value !== 0 ? 0 : 255;
    out[i] = grey;
    out[i + 1] = grey;
    out[i + 2] = grey;
    out[i + 3] = 255;
  }
  return { width, height, data: out };
}
