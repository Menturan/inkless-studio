import type { InklessDocument } from '../../document/schema';
import { createDocumentContent, createImageElement } from '../../editor/factories';
import { DEFAULT_PRINTABLE_WIDTH_DOTS } from '../../media/geometry';
import { createProject, putImage, type DimensionReader } from '../../storage';
import { uniqueDesignName } from './uniqueName';

const MIN_LENGTH_DOTS = 8;
const MAX_LENGTH_DOTS = 65_535;
/** Blank dots between stacked images (2 mm). */
export const IMAGE_GAP_DOTS = 16;

/** The images together would not fit on one strip. */
export class StripTooLargeError extends Error {
  constructor() {
    super('The images are too tall for one strip');
    this.name = 'StripTooLargeError';
  }
}

/** Height in dots of an image scaled to the strip's width, within the strip length limits. */
export function fitHeightDots(width: number, height: number): number {
  const scaled = Math.round((DEFAULT_PRINTABLE_WIDTH_DOTS * height) / width);
  return Math.min(MAX_LENGTH_DOTS, Math.max(MIN_LENGTH_DOTS, scaled));
}

/**
 * A new strip with the images stacked top to bottom, each fitted to the strip's width and
 * `IMAGE_GAP_DOTS` apart. The strip is as long as they are together.
 */
export async function createStripFromImages(
  blobs: readonly Blob[],
  baseName: string,
  readDimensions?: DimensionReader,
): Promise<InklessDocument> {
  const placed: { assetId: string; width: number; height: number; fitHeight: number }[] = [];
  for (const blob of blobs) {
    const stored = await putImage(blob, readDimensions);
    placed.push({
      assetId: stored.id,
      width: stored.width,
      height: stored.height,
      fitHeight: fitHeightDots(stored.width, stored.height),
    });
  }
  const length =
    placed.reduce((sum, image) => sum + image.fitHeight, 0) +
    IMAGE_GAP_DOTS * Math.max(0, placed.length - 1);
  if (length > MAX_LENGTH_DOTS) throw new StripTooLargeError();

  const content = createDocumentContent(
    { kind: 'strip', lengthDots: Math.max(MIN_LENGTH_DOTS, length) },
    await uniqueDesignName(baseName),
  );
  let top = 0;
  const elements = placed.map((image) => {
    const element = createImageElement({
      assetId: image.assetId,
      naturalWidth: image.width,
      naturalHeight: image.height,
      pageWidth: DEFAULT_PRINTABLE_WIDTH_DOTS,
      pageHeight: image.fitHeight,
    });
    const shifted = { ...element, y: element.y + top };
    top += image.fitHeight + IMAGE_GAP_DOTS;
    return shifted;
  });
  return createProject(
    { ...content, elements: [...content.elements, ...elements] },
    { draft: true },
  );
}
