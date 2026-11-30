import type { ImageElement } from '../../document/schema';

/** What the image editor changes on an element. */
export type ImageEdits = Pick<
  ImageElement,
  'crop' | 'flipX' | 'flipY' | 'adjustments' | 'dither' | 'threshold'
>;

export function editsOf(element: ImageElement): ImageEdits {
  return {
    crop: element.crop,
    flipX: element.flipX,
    flipY: element.flipY,
    adjustments: element.adjustments,
    dither: element.dither,
    threshold: element.threshold,
  };
}

interface Size {
  width: number;
  height: number;
}

export function cropEquals(a: ImageElement['crop'], b: ImageElement['crop']): boolean {
  if (a === null || b === null) return a === b;
  return a.x === b.x && a.y === b.y && a.width === b.width && a.height === b.height;
}

/** Aspect ratio (width / height) of what the element shows. */
export function shownAspect(crop: ImageElement['crop'], natural: Size): number {
  return crop === null ? natural.width / natural.height : crop.width / crop.height;
}

/**
 * The element with the edits applied. When the crop changed, the element keeps its width and
 * takes the height that matches the new crop, so the picture is not stretched.
 */
export function applyImageEdits(
  element: ImageElement,
  edits: ImageEdits,
  natural: Size,
): ImageElement {
  const cropChanged = !cropEquals(element.crop, edits.crop);
  const height = cropChanged
    ? Math.max(1, Math.round(element.width / shownAspect(edits.crop, natural)))
    : element.height;
  return { ...element, ...edits, height };
}
