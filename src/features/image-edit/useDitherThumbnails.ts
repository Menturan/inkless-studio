import { useDebouncedValue } from '@mantine/hooks';
import { useEffect, useRef, useState } from 'react';
import { DITHER_ALGORITHMS, type DitherAlgorithm } from '../../raster/types';
import type { ImageEdits } from './applyEdits';
import { canvasToRgba, drawImageSource, rgbaToCanvas } from './imageSource';
import type { PreviewService } from './previewService';
import { PREVIEW_DEBOUNCE_MS } from './useExactPreview';

/** Width in dots of the small version of the image the thumbnails are made from. */
const THUMBNAIL_DOTS = 64;

export type Thumbnails = Partial<Record<DitherAlgorithm, HTMLCanvasElement>>;

/** One small live preview of the image per dither algorithm (while `enabled`). */
export function useDitherThumbnails(
  bitmap: ImageBitmap | null,
  draft: ImageEdits,
  aspect: number,
  service: PreviewService,
  enabled: boolean,
): Thumbnails {
  // The algorithm itself is not part of the key: every thumbnail uses its own.
  const key = JSON.stringify([
    draft.crop,
    draft.flipX,
    draft.flipY,
    draft.adjustments,
    draft.threshold,
    aspect,
  ]);
  const [debouncedKey] = useDebouncedValue(key, PREVIEW_DEBOUNCE_MS);
  const latest = useRef({ draft, aspect, service });
  const [thumbnails, setThumbnails] = useState<Thumbnails>({});
  useEffect(() => {
    latest.current = { draft, aspect, service };
  });
  useEffect(() => {
    if (bitmap === null || !enabled) return;
    const { draft: current, aspect: ratio, service: raster } = latest.current;
    const run = { stale: false };
    const source = canvasToRgba(
      drawImageSource(bitmap, {
        crop: current.crop,
        flipX: current.flipX,
        flipY: current.flipY,
        width: THUMBNAIL_DOTS,
        height: Math.max(1, Math.round(THUMBNAIL_DOTS / ratio)),
      }),
    );
    void (async () => {
      for (const dither of DITHER_ALGORITHMS) {
        try {
          const preview = await raster.previewImage(source, {
            adjustments: current.adjustments,
            dither,
            threshold: current.threshold,
          });
          if (run.stale) return;
          const canvas = rgbaToCanvas(preview);
          setThumbnails((previous) => ({ ...previous, [dither]: canvas }));
        } catch (error) {
          console.error(error);
          return;
        }
      }
    })();
    return () => {
      run.stale = true;
    };
  }, [bitmap, enabled, debouncedKey]);
  return thumbnails;
}
