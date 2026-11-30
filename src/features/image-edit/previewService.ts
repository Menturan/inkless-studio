import type { ImageTreatment, RgbaImage } from '../../raster/types';

/**
 * What the image editor needs from the raster pipeline: the dithered result of one image.
 * The worker (`getRasterService()`) and the in-process `createRasterServiceImpl()` both fit.
 */
export interface PreviewService {
  previewImage: (rgba: RgbaImage, treatment: ImageTreatment) => RgbaImage | Promise<RgbaImage>;
}
