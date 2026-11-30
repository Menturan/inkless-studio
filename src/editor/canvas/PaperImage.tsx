import { useDebouncedValue } from '@mantine/hooks';
import { notifications } from '@mantine/notifications';
import { useEffect, useState } from 'react';
import { Image } from 'react-konva';
import type { DocumentContent } from '../../document/schema';
import { rgbaToCanvas } from '../../features/image-edit/imageSource';
import {
  DEFAULT_DOTS_PER_MM,
  DEFAULT_PRINTABLE_WIDTH_DOTS,
  extractPrintableBand,
  printableBand,
} from '../../media/geometry';
import type { Calibration } from '../../media/types';
import { getRasterService, transferPageLayers } from '../../raster';
import { getImage } from '../../storage';
import { clearOutsideMask } from '../render/bandCrop';
import { renderDocumentToLayers } from '../render/renderDocument';

const PAPER_DEBOUNCE_MS = 300;

interface Paper {
  canvas: HTMLCanvasElement;
  /** Where the printed band lies on the page, in dots. */
  x: number;
  crop: { x: number; y: number; width: number; height: number };
}

async function renderPaper(content: DocumentContent, calibration: Calibration): Promise<Paper> {
  const layers = await renderDocumentToLayers(content, {
    printableWidthDots: DEFAULT_PRINTABLE_WIDTH_DOTS,
    dotsPerMm: DEFAULT_DOTS_PER_MM,
    calibration,
    loadAsset: async (assetId) => (await getImage(assetId)).blob,
  });
  const mask = layers.mask;
  const { preview } = await getRasterService().renderPage(transferPageLayers(layers), '1bpp', {
    rotate90: false,
    rotate180: false,
  });
  const shown = mask ? clearOutsideMask(preview, mask) : preview;
  const { format } = content;
  if (format.kind !== 'label') {
    return {
      canvas: rgbaToCanvas(shown),
      x: 0,
      crop: { x: 0, y: 0, width: shown.width, height: shown.height },
    };
  }
  // The printed band is 48 mm wide; draw only the part that lies on the label.
  const band = printableBand(
    format.widthMm,
    calibration,
    DEFAULT_DOTS_PER_MM,
    DEFAULT_PRINTABLE_WIDTH_DOTS,
  );
  const labelWidth = Math.round(format.widthMm * DEFAULT_DOTS_PER_MM);
  const crop = extractPrintableBand(labelWidth, band);
  return {
    canvas: rgbaToCanvas(shown),
    x: crop.sourceX,
    crop: { x: crop.destX, y: 0, width: crop.width, height: shown.height },
  };
}

/**
 * Paper view: the whole design as it will print (1-bit), drawn over the editable nodes.
 * Read-only, debounced while the document changes.
 */
export function PaperImage({
  content,
  calibration,
}: {
  content: DocumentContent;
  calibration: Calibration;
}) {
  const [debounced] = useDebouncedValue(content, PAPER_DEBOUNCE_MS);
  const [paper, setPaper] = useState<Paper | null>(null);
  useEffect(() => {
    let stale = false;
    renderPaper(debounced, calibration)
      .then((next) => {
        if (!stale) setPaper(next);
      })
      .catch((error: unknown) => {
        console.error(error);
        notifications.show({
          color: 'red',
          title: 'Paper view failed',
          message: 'The design could not be rendered. Try again.',
        });
      });
    return () => {
      stale = true;
    };
  }, [debounced, calibration]);
  if (paper === null) return null;
  return (
    <Image
      image={paper.canvas}
      x={paper.x}
      crop={paper.crop}
      width={paper.crop.width}
      height={paper.crop.height}
      listening={false}
    />
  );
}
