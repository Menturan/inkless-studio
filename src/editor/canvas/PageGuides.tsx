import { Layer, Line } from 'react-konva';
import { SURFACES } from '../../theme';
import type { SnapGuide } from './snapping';
import { pageToScreen, type Viewport } from './viewport';

/** Dashed lines for the printable band and red snap guides, in screen coordinates. */
export function PageGuides({
  viewport,
  page,
  band,
  guides,
}: {
  viewport: Viewport;
  page: { width: number; height: number };
  band: { left: number; width: number } | null;
  guides: readonly SnapGuide[];
}) {
  const topLeft = pageToScreen(viewport, { x: 0, y: 0 });
  const bottom = topLeft.y + page.height * viewport.scale;
  const right = topLeft.x + page.width * viewport.scale;
  const bandX =
    band === null
      ? []
      : [band.left, band.left + band.width].filter((value) => value > 0 && value < page.width);
  return (
    <Layer listening={false}>
      {bandX.map((value) => {
        const x = topLeft.x + value * viewport.scale;
        return (
          <Line
            key={value}
            points={[x, topLeft.y, x, bottom]}
            stroke="#C9C5BC"
            strokeWidth={1}
            dash={[5, 4]}
          />
        );
      })}
      {guides.map((guide) => {
        if (guide.orientation === 'vertical') {
          const x = topLeft.x + guide.position * viewport.scale;
          return (
            <Line
              key={`v${String(guide.position)}`}
              points={[x, topLeft.y, x, bottom]}
              stroke={SURFACES.guide}
              strokeWidth={1}
            />
          );
        }
        const y = topLeft.y + guide.position * viewport.scale;
        return (
          <Line
            key={`h${String(guide.position)}`}
            points={[topLeft.x, y, right, y]}
            stroke={SURFACES.guide}
            strokeWidth={1}
          />
        );
      })}
    </Layer>
  );
}
