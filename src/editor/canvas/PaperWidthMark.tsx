import { Layer, Line, Text } from 'react-konva';
import { SURFACES } from '../../theme';
import { paperWidthSpan } from './paperWidthSpan';
import type { Viewport } from './viewport';

const LABEL_WIDTH = 52;
const FONT_SIZE = 10;
const CAP = 4;

/** The chosen paper's width above a strip's ruler, in screen coordinates (not zoomed itself). */
export function PaperWidthMark({
  viewport,
  pageWidthDots,
  paperWidthMm,
  dotsPerMm,
}: {
  viewport: Viewport;
  pageWidthDots: number;
  paperWidthMm: number;
  dotsPerMm: number;
}) {
  const { left, right, y, label } = paperWidthSpan(
    viewport,
    pageWidthDots,
    paperWidthMm,
    dotsPerMm,
  );
  const labelLeft = (left + right - LABEL_WIDTH) / 2;
  const labelRight = labelLeft + LABEL_WIDTH;
  const lines = [
    [left, y - CAP, left, y + CAP],
    [right, y - CAP, right, y + CAP],
    // The line leaves a gap for the label; zoomed far out only the end marks are left.
    ...(labelLeft > left
      ? [
          [left, y, labelLeft, y],
          [labelRight, y, right, y],
        ]
      : []),
  ];
  return (
    <Layer listening={false}>
      {lines.map((points) => (
        <Line key={points.join()} points={points} stroke={SURFACES.muted} strokeWidth={1} />
      ))}
      <Text
        x={labelLeft}
        y={y - FONT_SIZE / 2}
        width={LABEL_WIDTH}
        align="center"
        text={label}
        fontSize={FONT_SIZE}
        fontFamily="IBM Plex Mono"
        fill={SURFACES.muted}
      />
    </Layer>
  );
}
