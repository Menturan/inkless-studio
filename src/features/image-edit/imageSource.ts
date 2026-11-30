/**
 * Turns a stored image into the pixels one image element shows: the crop applied, flipped, and
 * scaled to the element's size in dots. The editor, the image editor and the off-screen
 * renderer all use this, so they agree on what "the image" is.
 */
import type { ImageElement } from '../../document/schema';
import { getImage } from '../../storage';
import type { RgbaImage } from '../../raster/types';

export interface ImageSourceSpec {
  crop: ImageElement['crop'];
  flipX: boolean;
  flipY: boolean;
  /** Target size in dots (whole numbers, at least 1). */
  width: number;
  height: number;
}

const CACHE_SIZE = 8;
const bitmaps = new Map<string, Promise<ImageBitmap>>();

/** The decoded original, cached by content hash (most recently used first to be evicted last). */
export function loadAssetBitmap(assetId: string): Promise<ImageBitmap> {
  const cached = bitmaps.get(assetId);
  if (cached) {
    bitmaps.delete(assetId);
    bitmaps.set(assetId, cached);
    return cached;
  }
  const loading = getImage(assetId).then(({ blob }) => createImageBitmap(blob));
  loading.catch(() => {
    bitmaps.delete(assetId);
  });
  bitmaps.set(assetId, loading);
  const oldest = bitmaps.keys().next();
  if (bitmaps.size > CACHE_SIZE && !oldest.done) bitmaps.delete(oldest.value);
  return loading;
}

function createCanvas(width: number, height: number): HTMLCanvasElement {
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  return canvas;
}

function context2d(canvas: HTMLCanvasElement): CanvasRenderingContext2D {
  const context = canvas.getContext('2d', { willReadFrequently: true });
  if (context === null) throw new Error('A 2D canvas is not available.');
  return context;
}

/** The crop clamped into the bitmap, or the whole bitmap. */
export function effectiveCrop(
  crop: ImageSourceSpec['crop'],
  bitmap: { width: number; height: number },
) {
  if (crop === null) return { x: 0, y: 0, width: bitmap.width, height: bitmap.height };
  const x = Math.min(Math.max(0, crop.x), bitmap.width - 1);
  const y = Math.min(Math.max(0, crop.y), bitmap.height - 1);
  return {
    x,
    y,
    width: Math.max(1, Math.min(crop.width, bitmap.width - x)),
    height: Math.max(1, Math.min(crop.height, bitmap.height - y)),
  };
}

export function drawImageSource(bitmap: ImageBitmap, spec: ImageSourceSpec): HTMLCanvasElement {
  const canvas = createCanvas(spec.width, spec.height);
  const context = context2d(canvas);
  const source = effectiveCrop(spec.crop, bitmap);
  context.imageSmoothingEnabled = true;
  context.imageSmoothingQuality = 'high';
  context.translate(spec.flipX ? spec.width : 0, spec.flipY ? spec.height : 0);
  context.scale(spec.flipX ? -1 : 1, spec.flipY ? -1 : 1);
  context.drawImage(
    bitmap,
    source.x,
    source.y,
    source.width,
    source.height,
    0,
    0,
    spec.width,
    spec.height,
  );
  return canvas;
}

export function canvasToRgba(canvas: HTMLCanvasElement): RgbaImage {
  const { data, width, height } = context2d(canvas).getImageData(0, 0, canvas.width, canvas.height);
  return { width, height, data };
}

export function rgbaToCanvas(image: RgbaImage): HTMLCanvasElement {
  const canvas = createCanvas(image.width, image.height);
  context2d(canvas).putImageData(
    new ImageData(new Uint8ClampedArray(image.data), image.width, image.height),
    0,
    0,
  );
  return canvas;
}

/** Size in dots for an element: whole numbers, never zero. */
export function dotSize(width: number, height: number): { width: number; height: number } {
  return { width: Math.max(1, Math.round(width)), height: Math.max(1, Math.round(height)) };
}

/** The element's pixels at its own size in dots, ready for `previewImage` or placing. */
export async function renderImageSource(
  element: Pick<ImageElement, 'assetId' | 'crop' | 'flipX' | 'flipY' | 'width' | 'height'>,
): Promise<HTMLCanvasElement> {
  const bitmap = await loadAssetBitmap(element.assetId);
  return drawImageSource(bitmap, {
    crop: element.crop,
    flipX: element.flipX,
    flipY: element.flipY,
    ...dotSize(element.width, element.height),
  });
}
