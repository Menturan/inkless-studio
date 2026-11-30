import { useDebouncedValue } from '@mantine/hooks';
import { useEffect, useRef, useState } from 'react';
import type { DocElement, ImageElement, QrElement } from '../../document/schema';
import {
  renderImageSource,
  canvasToRgba,
  rgbaToCanvas,
  dotSize,
} from '../../features/image-edit/imageSource';
import { renderQrCode } from '../../features/qr/render';
import { buildQrPayload } from '../../features/qr/payload';
import { getRasterService } from '../../raster';
import { getImage } from '../../storage';
import type { PixelResource } from './scene/describeElement';

export const PIXEL_DEBOUNCE_MS = 150;
const QR_DEBOUNCE_MS = 120;

const EMPTY: PixelResource = { status: 'empty' };

/**
 * Runs `compute` after `value` has stopped changing for `delay` ms (changes are detected by
 * content) and keeps the last result on screen while it works.
 */
function useComputedPixels<T>(
  value: T | null,
  delay: number,
  compute: (value: T) => Promise<PixelResource>,
): PixelResource {
  const key = value === null ? null : JSON.stringify(value);
  const [debouncedKey] = useDebouncedValue(key, delay);
  const latest = useRef(value);
  const [resource, setResource] = useState<PixelResource>({ status: 'loading' });
  useEffect(() => {
    latest.current = value;
  });
  useEffect(() => {
    const current = latest.current;
    if (debouncedKey === null || current === null) return;
    let stale = false;
    compute(current)
      .then((next) => {
        if (!stale) setResource(next);
      })
      .catch((error: unknown) => {
        console.error(error);
        if (!stale) setResource({ status: 'error' });
      });
    return () => {
      stale = true;
    };
    // `compute` is a module-level function; only the debounced content should restart the work.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [debouncedKey]);
  return value === null ? EMPTY : resource;
}

type ImageSpec = Pick<
  ImageElement,
  | 'assetId'
  | 'crop'
  | 'flipX'
  | 'flipY'
  | 'width'
  | 'height'
  | 'adjustments'
  | 'dither'
  | 'threshold'
>;

async function ditheredPreview(spec: ImageSpec): Promise<PixelResource> {
  const { width, height } = dotSize(spec.width, spec.height);
  const source = await renderImageSource({ ...spec, width, height });
  const preview = await getRasterService().previewImage(canvasToRgba(source), {
    adjustments: spec.adjustments,
    dither: spec.dither,
    threshold: spec.threshold,
  });
  return { status: 'ready', image: rgbaToCanvas(preview) };
}

type QrSpec = Pick<QrElement, 'content' | 'style' | 'size'>;

async function qrPreview(spec: QrSpec): Promise<PixelResource> {
  if (buildQrPayload(spec.content) === '') return EMPTY;
  const logo =
    spec.style.logoAssetId === null ? null : (await getImage(spec.style.logoAssetId)).blob;
  try {
    const png = await renderQrCode({
      content: spec.content,
      style: spec.style,
      sizeDots: dotSize(spec.size, spec.size).width,
      logo,
    });
    return { status: 'ready', image: await createImageBitmap(png) };
  } catch (error) {
    // Content too long for any QR code: shown as a placeholder, the panel explains.
    if (error instanceof RangeError) return { status: 'error' };
    throw error;
  }
}

/**
 * The pixels an element needs on screen: the exact dithered preview for an image (computed in
 * the worker at the element's dot size) and the rendered code for a QR code. Other elements
 * need none.
 */
export function useElementPixels(element: DocElement): PixelResource {
  const imageSpec: ImageSpec | null =
    element.type === 'image'
      ? {
          assetId: element.assetId,
          crop: element.crop,
          flipX: element.flipX,
          flipY: element.flipY,
          width: element.width,
          height: element.height,
          adjustments: element.adjustments,
          dither: element.dither,
          threshold: element.threshold,
        }
      : null;
  const qrSpec: QrSpec | null =
    element.type === 'qr'
      ? { content: element.content, style: element.style, size: element.size }
      : null;
  const image = useComputedPixels(imageSpec, PIXEL_DEBOUNCE_MS, ditheredPreview);
  const qr = useComputedPixels(qrSpec, QR_DEBOUNCE_MS, qrPreview);
  return element.type === 'image' ? image : qr;
}
