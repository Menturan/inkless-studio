import Konva from 'konva';
import type { DocElement, DocumentContent, ImageElement, QrElement } from '../../document/schema';
import { emojiCandidates } from '../../fonts/emojiText';
import { ensureFontsLoaded } from '../../fonts/load';
import { buildQrPayload } from '../../features/qr/payload';
import { renderQrCode } from '../../features/qr/render';
import { drawImageSource, dotSize } from '../../features/image-edit/imageSource';
import { mmToDots, pageSizeDots, printableBand } from '../../media/geometry';
import type { ImageTreatment, PageLayers, RgbaImage } from '../../raster/types';
import type { RenderDocumentOptions, RenderDocumentToLayers } from '../api';
import { buildElementGroup } from '../canvas/scene/buildNode';
import { describeElement, NO_RESOURCE, type PixelResource } from '../canvas/scene/describeElement';
import { cropToBand, labelShapeMask } from './bandCrop';

type Loader = RenderDocumentOptions['loadAsset'];

function treatmentOf(element: ImageElement): ImageTreatment {
  return {
    adjustments: element.adjustments,
    dither: element.dither,
    threshold: element.threshold,
  };
}

async function imagePixels(
  element: ImageElement,
  bitmapFor: (assetId: string) => Promise<ImageBitmap>,
): Promise<PixelResource> {
  const bitmap = await bitmapFor(element.assetId);
  return {
    status: 'ready',
    image: drawImageSource(bitmap, {
      crop: element.crop,
      flipX: element.flipX,
      flipY: element.flipY,
      ...dotSize(element.width, element.height),
    }),
  };
}

async function qrPixels(element: QrElement, loadAsset: Loader): Promise<PixelResource> {
  // An empty code prints nothing; one that cannot be drawn throws instead of printing blank.
  if (buildQrPayload(element.content) === '') return { status: 'empty' };
  const logo =
    element.style.logoAssetId === null ? null : await loadAsset(element.style.logoAssetId);
  const png = await renderQrCode({
    content: element.content,
    style: element.style,
    sizeDots: dotSize(element.size, element.size).width,
    logo,
  });
  return { status: 'ready', image: await createImageBitmap(png) };
}

function drawLayer(width: number, height: number, elements: Konva.Group[]): RgbaImage {
  const stage = new Konva.Stage({ container: document.createElement('div'), width, height });
  const layer = new Konva.Layer();
  stage.add(layer);
  for (const group of elements) layer.add(group);
  const canvas = layer.toCanvas({ x: 0, y: 0, width, height, pixelRatio: 1 });
  const context = canvas.getContext('2d');
  if (context === null) throw new Error('A 2D canvas is not available.');
  const { data } = context.getImageData(0, 0, width, height);
  stage.destroy();
  return { width, height, data };
}

/** Everything the layers draw is loaded first, so drawing itself is synchronous. */
async function loadPixels(
  elements: readonly DocElement[],
  loadAsset: Loader,
): Promise<Map<string, PixelResource>> {
  const bitmaps = new Map<string, Promise<ImageBitmap>>();
  const bitmapFor = (assetId: string): Promise<ImageBitmap> => {
    let bitmap = bitmaps.get(assetId);
    if (bitmap === undefined) {
      bitmap = loadAsset(assetId).then((blob) => createImageBitmap(blob));
      bitmaps.set(assetId, bitmap);
    }
    return bitmap;
  };
  const entries = await Promise.all(
    elements.map(async (element): Promise<[string, PixelResource] | null> => {
      if (element.type === 'image') return [element.id, await imagePixels(element, bitmapFor)];
      if (element.type === 'qr') return [element.id, await qrPixels(element, loadAsset)];
      return null;
    }),
  );
  return new Map(entries.filter((entry) => entry !== null));
}

export const renderDocumentToLayers: RenderDocumentToLayers = async (
  content: DocumentContent,
  options: RenderDocumentOptions,
): Promise<PageLayers> => {
  const { printableWidthDots, dotsPerMm, calibration, loadAsset } = options;
  const page = pageSizeDots(content.format, printableWidthDots, dotsPerMm);
  const visible = content.elements.filter((element) => !element.hidden);

  const texts = visible.filter((element) => element.type === 'text');
  await ensureFontsLoaded(
    texts.map((element) => element.fontFamily),
    [...new Set(texts.map((element) => element.fontStyle))],
    emojiCandidates(texts.map((element) => element.text)),
  );
  const pixels = await loadPixels(visible, loadAsset);

  const groupFor = (element: DocElement): Konva.Group =>
    buildElementGroup(
      describeElement(
        element,
        { pixels: pixels.get(element.id) ?? NO_RESOURCE },
        { screen: false },
      ),
    );

  const label = content.format.kind === 'label' ? content.format : null;
  const band = label
    ? printableBand(label.widthMm, calibration, dotsPerMm, printableWidthDots)
    : null;
  const finish = (image: RgbaImage): RgbaImage => (band ? cropToBand(image, band) : image);

  const imageLayers = visible
    .filter((element) => element.type === 'image')
    .map((element) => ({
      rgba: finish(drawLayer(page.width, page.height, [groupFor(element)])),
      treatment: treatmentOf(element),
    }));
  const vectorLayer = finish(
    drawLayer(
      page.width,
      page.height,
      visible.filter((element) => element.type !== 'image').map(groupFor),
    ),
  );

  const layers: PageLayers = {
    width: vectorLayer.width,
    height: vectorLayer.height,
    imageLayers,
    vectorLayer,
  };
  if (label && band) {
    layers.mask = cropToBand(
      labelShapeMask(
        page.width,
        page.height,
        label.shape,
        mmToDots(label.cornerRadiusMm, dotsPerMm),
      ),
      band,
    );
  }
  return layers;
};
