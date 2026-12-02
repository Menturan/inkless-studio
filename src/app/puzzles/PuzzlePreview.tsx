import { Alert, Loader } from '@mantine/core';
import { useEffect, useRef, useState } from 'react';
import type { DocumentContent } from '../../document/schema';
import { NEUTRAL_CALIBRATION } from '../../media/types';
import { getImage } from '../../storage';
import { friendlyError } from '../errors/friendlyError';
import { renderPrintPage, type PrintGeometry } from '../print/buildPrintJob';
import { printPageDeps } from '../print/printJobDeps';
import { rasterToRgba } from '../print/rasterPreview';
import styles from './PuzzlePage.module.css';

interface PuzzlePreviewProps {
  /** The composed puzzle; `null` while it cannot be made, the last image stays. */
  content: DocumentContent | null;
  geometry: PrintGeometry;
}

async function loadAsset(assetId: string): Promise<Blob> {
  return (await getImage(assetId)).blob;
}

/** The puzzle as it prints (1 bit), on paper between the striped edges; scrolls on its own. */
export function PuzzlePreview({ content, geometry }: PuzzlePreviewProps) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [drawn, setDrawn] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const { printableWidthDots, dotsPerMm } = geometry;

  useEffect(() => {
    if (content === null) return;
    let cancelled = false;
    renderPrintPage(
      {
        content,
        geometry: { printableWidthDots, dotsPerMm },
        calibration: NEUTRAL_CALIBRATION,
        mode: '1bpp',
        rotate180: false,
        loadAsset,
      },
      printPageDeps,
    ).then(
      (raster) => {
        const canvas = canvasRef.current;
        const context = canvas?.getContext('2d');
        if (cancelled || canvas === null || !context) return;
        const rgba = rasterToRgba(raster);
        canvas.width = rgba.width;
        canvas.height = rgba.height;
        context.putImageData(
          new ImageData(new Uint8ClampedArray(rgba.data), rgba.width, rgba.height),
          0,
          0,
        );
        setDrawn(true);
        setError(null);
      },
      (failure: unknown) => {
        if (!cancelled) setError(friendlyError(failure));
      },
    );
    return () => {
      cancelled = true;
    };
  }, [content, printableWidthDots, dotsPerMm]);

  return (
    <div className={styles.stage}>
      <span className={[styles.edge, styles.edgeLeft].join(' ')} aria-hidden />
      <span className={[styles.edge, styles.edgeRight].join(' ')} aria-hidden />
      <div className={styles.scroller}>
        <div className={styles.paper}>
          <canvas
            ref={canvasRef}
            role="img"
            aria-label="Print preview"
            style={{ display: drawn ? 'block' : 'none' }}
          />
          {!drawn && error === null && (
            <div style={{ padding: 40, textAlign: 'center' }}>
              <Loader color="ink.9" size="sm" />
            </div>
          )}
        </div>
      </div>
      {error !== null && (
        <Alert
          color="red"
          role="alert"
          title="The preview couldn't be made"
          style={{ position: 'absolute', left: 12, right: 12, bottom: 12 }}
        >
          {error}
        </Alert>
      )}
    </div>
  );
}
