import { Ellipse, Rect } from 'react-konva';
import type { DocFormat } from '../../document/schema';
import { mmToDots } from '../../media/geometry';

const SHADOW = {
  shadowColor: 'rgba(20,20,20,0.18)',
  shadowBlur: 24,
  shadowOffsetY: 8,
  shadowForStrokeEnabled: false,
};

/** The white paper (the label shape for labels), drawn in page dots. */
export function PageBackdrop({
  format,
  width,
  height,
  dotsPerMm,
}: {
  format: DocFormat;
  width: number;
  height: number;
  dotsPerMm: number;
}) {
  if (format.kind === 'label' && format.shape === 'circle') {
    return (
      <Ellipse
        x={width / 2}
        y={height / 2}
        radiusX={width / 2}
        radiusY={height / 2}
        fill="#FFFFFF"
        listening={false}
        {...SHADOW}
      />
    );
  }
  const cornerRadius =
    format.kind === 'label' && format.shape === 'rounded'
      ? mmToDots(format.cornerRadiusMm, dotsPerMm)
      : 0;
  return (
    <Rect
      width={width}
      height={height}
      cornerRadius={cornerRadius}
      fill="#FFFFFF"
      listening={false}
      {...SHADOW}
    />
  );
}
