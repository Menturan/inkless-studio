import { adjust } from './adjust';
import { dither } from './dither';
import { toGray } from './gray';
import { renderPage } from './page';
import { previewImage } from './preview';
import type { RasterService } from './types';

/** The in-process implementation of the worker API. */
export function createRasterServiceImpl(): RasterService {
  return { toGray, adjust, dither, renderPage, previewImage };
}
