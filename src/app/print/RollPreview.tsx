import { Box } from '@mantine/core';
import { useEffect, useRef } from 'react';
import { SURFACES } from '../../theme';
import type { PrintJob } from './buildPrintJob';
import { rasterToRgba } from './rasterPreview';
import { stickerPath } from './stickerPath';

const ROLL_COLOR = '#E1DCD0';

/**
 * The composed job as it prints: the raster's own dots on the roll, with the liner between
 * stickers shown for die-cut paper.
 */
export function RollPreview({ job }: { job: PrintJob }) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const { raster, outlines } = job;

  useEffect(() => {
    const canvas = canvasRef.current;
    const context = canvas?.getContext('2d');
    if (canvas === null || !context) return;
    const rgba = rasterToRgba(raster);
    canvas.width = rgba.width;
    canvas.height = rgba.height;
    context.putImageData(
      new ImageData(new Uint8ClampedArray(rgba.data), rgba.width, rgba.height),
      0,
      0,
    );
  }, [raster]);

  const liner =
    `M0 0H${String(raster.width)}V${String(raster.height)}H0Z` + outlines.map(stickerPath).join('');

  return (
    <Box style={{ position: 'relative', width: '100%' }}>
      <Box
        bg={ROLL_COLOR}
        p="10px 10px 0"
        style={{ borderRadius: '6px 6px 0 0', boxShadow: 'inset 0 0 0 1px #D3CEC2' }}
      >
        <Box style={{ position: 'relative', lineHeight: 0 }}>
          <canvas
            ref={canvasRef}
            role="img"
            aria-label="Print preview"
            style={{ width: '100%', height: 'auto', background: '#fff', display: 'block' }}
          />
          {outlines.length > 0 && (
            <svg
              viewBox={`0 0 ${String(raster.width)} ${String(raster.height)}`}
              preserveAspectRatio="none"
              aria-hidden
              style={{ position: 'absolute', inset: 0, width: '100%', height: '100%' }}
            >
              <path d={liner} fill={ROLL_COLOR} fillRule="evenodd" />
              {outlines.map((outline, index) => (
                <path
                  key={index}
                  d={stickerPath(outline)}
                  fill="none"
                  stroke={SURFACES.muted}
                  strokeOpacity={0.45}
                  strokeWidth={1}
                  vectorEffect="non-scaling-stroke"
                />
              ))}
            </svg>
          )}
        </Box>
      </Box>
    </Box>
  );
}
