import { dotsToRgba } from './page';
import { imageLayerDots } from './layer';
import type { ImageTreatment, RgbaImage } from './types';

/** The dithered result of one image alone, as black-on-white RGBA, for the live preview. */
export function previewImage(rgba: RgbaImage, treatment: ImageTreatment): RgbaImage {
  return dotsToRgba(imageLayerDots(rgba, treatment), '1bpp');
}
