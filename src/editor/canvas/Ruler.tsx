import { Layer, Line, Text } from 'react-konva';
import { dotsToMm } from '../../media/geometry';
import { SURFACES } from '../../theme';
import { pageToScreen, type Viewport } from './viewport';

const TICK = 6;
const LABEL_STEP_MM = 10;

/** A millimetre ruler along the top of the page, in screen coordinates (not zoomed itself). */
export function Ruler({
  viewport,
  pageWidthDots,
  dotsPerMm,
}: {
  viewport: Viewport;
  pageWidthDots: number;
  dotsPerMm: number;
}) {
  const widthMm = dotsToMm(pageWidthDots, dotsPerMm);
  const top = pageToScreen(viewport, { x: 0, y: 0 }).y - 8;
  const pixelsPerMm = dotsPerMm * viewport.scale;
  // Small ticks only where they are at least 4 px apart.
  const tickStep = pixelsPerMm >= 4 ? 1 : pixelsPerMm >= 2 ? 2 : 5;
  const ticks: number[] = [];
  for (let mm = 0; mm <= widthMm; mm += tickStep) ticks.push(mm);
  const labels: number[] = [];
  for (let mm = 0; mm <= widthMm; mm += LABEL_STEP_MM) labels.push(mm);
  const lastLabel = Math.round(widthMm * 10) / 10;
  if (!labels.includes(lastLabel) && widthMm - (labels.at(-1) ?? 0) > 3) labels.push(lastLabel);
  return (
    <Layer listening={false}>
      <Line
        points={[viewport.x, top, viewport.x + pageWidthDots * viewport.scale, top]}
        stroke={SURFACES.muted}
        strokeWidth={1}
      />
      {ticks.map((mm) => (
        <Line
          key={mm}
          points={[
            viewport.x + mm * pixelsPerMm,
            top - (mm % LABEL_STEP_MM === 0 ? TICK : TICK / 2),
            viewport.x + mm * pixelsPerMm,
            top,
          ]}
          stroke={SURFACES.muted}
          strokeWidth={1}
        />
      ))}
      {labels.map((mm) => (
        <Text
          key={mm}
          x={viewport.x + mm * pixelsPerMm - 15}
          y={top - TICK - 14}
          width={30}
          align="center"
          text={String(mm)}
          fontSize={10}
          fontFamily="IBM Plex Mono"
          fill={SURFACES.muted}
        />
      ))}
    </Layer>
  );
}
