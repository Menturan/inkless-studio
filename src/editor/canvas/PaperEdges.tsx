import type Konva from 'konva';
import { Group, Line, Shape } from 'react-konva';

const EDGE_FILL = '#E4E1DA';
const STRIPE_COLOR = 'rgba(94,91,85,0.16)';
const BORDER_COLOR = '#A8A49B';
/** Distance between two stripes, measured across them, in dots. */
const STRIPE_SPACING = 7;

interface Band {
  x: number;
  y: number;
  width: number;
  height: number;
}

/** Fills the band and draws 135° stripes inside it. */
function drawBand(context: Konva.Context, band: Band) {
  context.save();
  context.beginPath();
  context.rect(0, 0, band.width, band.height);
  context.clip();
  context.setAttr('fillStyle', EDGE_FILL);
  context.fillRect(0, 0, band.width, band.height);
  context.setAttr('strokeStyle', STRIPE_COLOR);
  context.setAttr('lineWidth', 1);
  const step = STRIPE_SPACING * Math.SQRT2;
  context.beginPath();
  for (let sum = 0; sum <= band.width + band.height; sum += step) {
    context.moveTo(sum, 0);
    context.lineTo(sum - band.height, band.height);
  }
  context.stroke();
  context.restore();
}

/**
 * The unprintable paper beside the page: left and right of a strip, above and below a banner
 * (which is designed lengthways). Drawn in page dots, never hit by taps.
 */
export function PaperEdges({
  kind,
  page,
  edgeDots,
}: {
  kind: 'strip' | 'banner';
  page: { width: number; height: number };
  /** Width of one edge in dots. */
  edgeDots: number;
}) {
  if (edgeDots <= 0) return null;
  const bands: Band[] =
    kind === 'strip'
      ? [
          { x: -edgeDots, y: 0, width: edgeDots, height: page.height },
          { x: page.width, y: 0, width: edgeDots, height: page.height },
        ]
      : [
          { x: 0, y: -edgeDots, width: page.width, height: edgeDots },
          { x: 0, y: page.height, width: page.width, height: edgeDots },
        ];
  return (
    <Group listening={false} name="paper-edges">
      {bands.map((band) => (
        <Group key={`${String(band.x)},${String(band.y)}`} x={band.x} y={band.y} listening={false}>
          <Shape
            width={band.width}
            height={band.height}
            listening={false}
            sceneFunc={(context) => {
              drawBand(context, band);
            }}
          />
          <Line
            points={
              kind === 'strip'
                ? [band.x < 0 ? band.width : 0, 0, band.x < 0 ? band.width : 0, band.height]
                : [0, band.y < 0 ? band.height : 0, band.width, band.y < 0 ? band.height : 0]
            }
            stroke={BORDER_COLOR}
            strokeWidth={1}
            strokeScaleEnabled={false}
            dash={[4, 3]}
            listening={false}
          />
        </Group>
      ))}
    </Group>
  );
}
