import { dotsToRgba, unpack1bpp, unpack4bpp } from '../../raster';
import type { Raster, RgbaImage } from '../../raster/types';

/** The raster's dots as black-on-white pixels, for drawing the roll preview. */
export function rasterToRgba(raster: Raster): RgbaImage {
  const dots =
    raster.mode === '4bpp'
      ? unpack4bpp(raster.data, raster.width, raster.height)
      : unpack1bpp(raster.data, raster.width, raster.height);
  return dotsToRgba(dots, raster.mode);
}
