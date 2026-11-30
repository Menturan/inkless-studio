import { useDebouncedValue } from '@mantine/hooks';
import { useEffect, useRef, useState } from 'react';
import type { ImageEdits } from './applyEdits';
import { canvasToRgba, drawImageSource, rgbaToCanvas } from './imageSource';
import type { PreviewService } from './previewService';

export const PREVIEW_DEBOUNCE_MS = 150;

export interface PreviewSize {
  width: number;
  height: number;
}

/** The dithered result of the draft at the element's real dot size, `null` until the first. */
export function useExactPreview(
  bitmap: ImageBitmap | null,
  draft: ImageEdits,
  size: PreviewSize,
  service: PreviewService,
): { canvas: HTMLCanvasElement | null; failed: boolean } {
  const key = JSON.stringify([draft, size]);
  const [debouncedKey] = useDebouncedValue(key, PREVIEW_DEBOUNCE_MS);
  const latest = useRef({ draft, size, service });
  const [result, setResult] = useState<{ canvas: HTMLCanvasElement | null; failed: boolean }>({
    canvas: null,
    failed: false,
  });
  useEffect(() => {
    latest.current = { draft, size, service };
  });
  useEffect(() => {
    if (bitmap === null) return;
    const { draft: current, size: target, service: raster } = latest.current;
    let stale = false;
    const source = drawImageSource(bitmap, {
      crop: current.crop,
      flipX: current.flipX,
      flipY: current.flipY,
      ...target,
    });
    Promise.resolve(
      raster.previewImage(canvasToRgba(source), {
        adjustments: current.adjustments,
        dither: current.dither,
        threshold: current.threshold,
      }),
    )
      .then((preview) => {
        if (!stale) setResult({ canvas: rgbaToCanvas(preview), failed: false });
      })
      .catch((error: unknown) => {
        console.error(error);
        if (!stale) setResult((previous) => ({ ...previous, failed: true }));
      });
    return () => {
      stale = true;
    };
  }, [bitmap, debouncedKey]);
  return result;
}
