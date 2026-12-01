/**
 * The one description of how an element is drawn. The on-screen canvas turns these specs into
 * react-konva nodes (`SpecNode`) and the off-screen renderer into Konva nodes (`buildNode`), so
 * both draw exactly the same thing.
 */
import type Konva from 'konva';
import type {
  DocElement,
  Ink,
  LineElement,
  QrElement,
  ShapeElement,
  SymbolElement,
  TextElement,
} from '../../../document/schema';
import { cssFontParts } from '../../../fonts/catalogue';
import { canvasFontFamily } from '../../../fonts/stack';
import { SURFACES } from '../../../theme';
import {
  HEART_PATH,
  HEART_SIZE,
  dashFor,
  innerBox,
  starPoints,
  trianglePoints,
} from './shapeGeometry';

export type NodeSpec =
  | { kind: 'rect'; config: Konva.RectConfig }
  | { kind: 'ellipse'; config: Konva.EllipseConfig }
  | { kind: 'line'; config: Konva.LineConfig }
  | { kind: 'path'; config: Konva.PathConfig }
  | { kind: 'arrow'; config: Konva.ArrowConfig }
  | { kind: 'text'; config: Konva.TextConfig }
  | { kind: 'label'; tag: Konva.TagConfig; text: Konva.TextConfig }
  | { kind: 'image'; config: Konva.ImageConfig };

export interface ElementSpec {
  id: string;
  group: { x: number; y: number; rotation: number };
  nodes: NodeSpec[];
}

/** What an element that needs pixels (image, QR code) has to draw. */
export type PixelResource =
  | { status: 'loading' }
  | { status: 'empty' }
  | { status: 'error' }
  | { status: 'ready'; image: CanvasImageSource };

export const NO_RESOURCE: PixelResource = { status: 'loading' };

export interface DescribeOptions {
  /** On screen: placeholders while pixels are missing and a transparent hit area. */
  screen: boolean;
}

export const INK_COLOR: Record<Ink, string> = { black: '#000000', white: '#FFFFFF' };

const PLACEHOLDER_FILL = '#F1EFEA';
const PLACEHOLDER_STROKE = '#C9C5BC';

function konvaFontStyle(slant: 'normal' | 'italic', weight: number): string {
  const parts = [slant === 'italic' ? 'italic' : '', weight === 700 ? 'bold' : ''].filter(Boolean);
  return parts.length > 0 ? parts.join(' ') : 'normal';
}

function textConfig(element: TextElement): Konva.TextConfig {
  const { weight, slant } = cssFontParts(element.fontStyle);
  return {
    text: element.text,
    fontFamily: canvasFontFamily(element.fontFamily),
    fontSize: element.fontSize,
    fontStyle: konvaFontStyle(slant, weight),
    textDecoration: element.underline ? 'underline' : '',
    align: element.align,
    lineHeight: element.lineHeight,
    letterSpacing: element.letterSpacing,
    width: element.width,
    padding: element.padding,
    wrap: 'word',
    fill: INK_COLOR[element.fill],
  };
}

function textNodes(element: TextElement): NodeSpec[] {
  const text = textConfig(element);
  if (element.background === null) return [{ kind: 'text', config: text }];
  return [{ kind: 'label', tag: { fill: INK_COLOR[element.background] }, text }];
}

function placeholder(width: number, height: number, label: string | null): NodeSpec[] {
  const box: NodeSpec = {
    kind: 'rect',
    config: {
      width,
      height,
      fill: PLACEHOLDER_FILL,
      stroke: PLACEHOLDER_STROKE,
      strokeWidth: 1,
      strokeScaleEnabled: false,
      dash: [6, 4],
    },
  };
  if (label === null) return [box];
  return [
    box,
    {
      kind: 'text',
      config: {
        text: label,
        width,
        height,
        align: 'center',
        verticalAlign: 'middle',
        fontSize: Math.max(8, Math.min(18, width / 8)),
        fontFamily: 'Inter Variable',
        fill: SURFACES.muted,
        listening: false,
      },
    },
  ];
}

function pixelNodes(
  resource: PixelResource,
  width: number,
  height: number,
  options: DescribeOptions,
  labels: { empty: string | null; error: string },
): NodeSpec[] {
  if (resource.status === 'ready') {
    return [{ kind: 'image', config: { image: resource.image, width, height } }];
  }
  if (!options.screen) return [];
  switch (resource.status) {
    case 'loading':
      return placeholder(width, height, null);
    case 'empty':
      return placeholder(width, height, labels.empty);
    case 'error':
      return placeholder(width, height, labels.error);
  }
}

function shapeNodes(element: ShapeElement): NodeSpec[] {
  const { width, height, strokeWidth } = element;
  const stroke = element.stroke === null || strokeWidth === 0 ? null : INK_COLOR[element.stroke];
  const effectiveStroke = stroke === null ? 0 : strokeWidth;
  const box = innerBox(width, height, effectiveStroke);
  const style = {
    fill: element.fill === null ? undefined : INK_COLOR[element.fill],
    stroke: stroke ?? undefined,
    strokeWidth: effectiveStroke,
    dash: element.dashed && stroke !== null ? dashFor(strokeWidth) : undefined,
    lineJoin: 'round' as const,
  };
  switch (element.shape) {
    case 'rect':
      return [
        {
          kind: 'rect',
          config: {
            ...style,
            ...box,
            cornerRadius: Math.min(element.cornerRadius, box.width / 2, box.height / 2),
          },
        },
      ];
    case 'ellipse':
      return [
        {
          kind: 'ellipse',
          config: {
            ...style,
            x: box.x + box.width / 2,
            y: box.y + box.height / 2,
            radiusX: box.width / 2,
            radiusY: box.height / 2,
          },
        },
      ];
    case 'triangle':
      return [{ kind: 'line', config: { ...style, points: trianglePoints(box), closed: true } }];
    case 'star':
      return [{ kind: 'line', config: { ...style, points: starPoints(box), closed: true } }];
    case 'heart':
      return [
        {
          kind: 'path',
          config: {
            ...style,
            data: HEART_PATH,
            x: box.x,
            y: box.y,
            scaleX: box.width / HEART_SIZE,
            scaleY: box.height / HEART_SIZE,
            strokeScaleEnabled: false,
          },
        },
      ];
  }
}

function lineNodes(element: LineElement): NodeSpec[] {
  const color = INK_COLOR[element.stroke];
  const pointer = Math.max(element.strokeWidth * 3, 12);
  return [
    {
      kind: 'arrow',
      config: {
        points: [0, 0, element.dx, element.dy],
        stroke: color,
        fill: color,
        strokeWidth: element.strokeWidth,
        dash: element.dashed ? dashFor(element.strokeWidth) : undefined,
        pointerAtBeginning: element.startArrow,
        pointerAtEnding: element.endArrow,
        pointerLength: pointer,
        pointerWidth: pointer,
        hitStrokeWidth: Math.max(element.strokeWidth, 24),
      },
    },
  ];
}

/** The icon's paths on its viewBox square, scaled to the element's size. */
function symbolNodes(element: SymbolElement): NodeSpec[] {
  const scale = element.size / element.viewBox;
  const color = INK_COLOR[element.ink];
  const stroked = element.mode === 'stroke';
  return element.paths.map((data) => ({
    kind: 'path',
    config: {
      data,
      scaleX: scale,
      scaleY: scale,
      fill: stroked ? undefined : color,
      stroke: stroked ? color : undefined,
      // In viewBox units: the scale carries it to the element's size.
      strokeWidth: stroked ? element.strokeWidth : 0,
      lineCap: 'round',
      lineJoin: 'round',
    },
  }));
}

/** A transparent rectangle that gives non-text elements their whole box as hit area. */
function hitFrame(width: number, height: number): NodeSpec {
  return { kind: 'rect', config: { width, height, fill: 'rgba(0,0,0,0)' } };
}

function boxOf(element: DocElement): { width: number; height: number } | null {
  switch (element.type) {
    case 'image':
    case 'shape':
      return { width: element.width, height: element.height };
    case 'qr':
    case 'symbol':
      return { width: element.size, height: element.size };
    case 'text':
    case 'line':
      return null;
  }
}

function qrNodes(
  element: QrElement,
  resource: PixelResource,
  options: DescribeOptions,
): NodeSpec[] {
  return pixelNodes(resource, element.size, element.size, options, {
    empty: 'Add content',
    error: 'Too much content',
  });
}

export function describeElement(
  element: DocElement,
  resources: { pixels: PixelResource },
  options: DescribeOptions,
): ElementSpec {
  const nodes = ((): NodeSpec[] => {
    switch (element.type) {
      case 'text':
        return textNodes(element);
      case 'image':
        return pixelNodes(resources.pixels, element.width, element.height, options, {
          empty: null,
          error: 'Image unavailable',
        });
      case 'qr':
        return qrNodes(element, resources.pixels, options);
      case 'shape':
        return shapeNodes(element);
      case 'line':
        return lineNodes(element);
      case 'symbol':
        return symbolNodes(element);
    }
  })();
  const box = boxOf(element);
  return {
    id: element.id,
    group: { x: element.x, y: element.y, rotation: element.rotation },
    nodes: options.screen && box !== null ? [hitFrame(box.width, box.height), ...nodes] : nodes,
  };
}
