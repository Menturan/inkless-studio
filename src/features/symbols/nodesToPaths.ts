/**
 * Turns the SVG nodes of an icon (tabler's `[tag, attributes]` pairs) into path data, so a
 * symbol is drawn with one kind of Konva node whatever the icon was made of.
 */
import { z } from '../../lib/zod';

export const svgNodeSchema = z.tuple([z.string(), z.record(z.string(), z.string())]);
export const svgNodesSchema = z.array(svgNodeSchema);
export type SvgNode = z.infer<typeof svgNodeSchema>;

/** Tabler's invisible box that gives every outline icon the same bounds. */
const BOUNDING_BOX_PATH = 'M0 0h24v24H0z';

function num(value: number): string {
  return String(Math.round(value * 1000) / 1000);
}

function read(attributes: Record<string, string>, name: string, fallback = 0): number | null {
  const raw = attributes[name];
  if (raw === undefined) return fallback;
  const value = Number.parseFloat(raw);
  return Number.isFinite(value) ? value : null;
}

function ellipsePath(cx: number, cy: number, rx: number, ry: number): string {
  return `M${num(cx - rx)} ${num(cy)}a${num(rx)} ${num(ry)} 0 1 0 ${num(2 * rx)} 0a${num(rx)} ${num(ry)} 0 1 0 ${num(-2 * rx)} 0z`;
}

function rectPath(x: number, y: number, w: number, h: number, rx: number, ry: number): string {
  const cx = Math.min(rx, w / 2);
  const cy = Math.min(ry, h / 2);
  if (cx <= 0 || cy <= 0) return `M${num(x)} ${num(y)}h${num(w)}v${num(h)}h${num(-w)}z`;
  return (
    `M${num(x + cx)} ${num(y)}h${num(w - 2 * cx)}a${num(cx)} ${num(cy)} 0 0 1 ${num(cx)} ${num(cy)}` +
    `v${num(h - 2 * cy)}a${num(cx)} ${num(cy)} 0 0 1 ${num(-cx)} ${num(cy)}` +
    `h${num(2 * cx - w)}a${num(cx)} ${num(cy)} 0 0 1 ${num(-cx)} ${num(-cy)}` +
    `v${num(2 * cy - h)}a${num(cx)} ${num(cy)} 0 0 1 ${num(cx)} ${num(-cy)}z`
  );
}

function pointsPath(points: string, close: boolean): string | null {
  const values = points
    .split(/[\s,]+/)
    .filter((part) => part !== '')
    .map(Number.parseFloat);
  if (values.length < 4 || values.length % 2 !== 0 || values.some((v) => !Number.isFinite(v))) {
    return null;
  }
  let path = '';
  for (let index = 0; index < values.length; index += 2) {
    path += `${index === 0 ? 'M' : 'L'}${num(values[index] ?? 0)} ${num(values[index + 1] ?? 0)}`;
  }
  return close ? `${path}z` : path;
}

function nodeToPath(tag: string, attributes: Record<string, string>): string | null {
  switch (tag) {
    case 'path':
      return attributes.d ?? null;
    case 'circle': {
      const [cx, cy, r] = [read(attributes, 'cx'), read(attributes, 'cy'), read(attributes, 'r')];
      return cx === null || cy === null || r === null || r <= 0 ? null : ellipsePath(cx, cy, r, r);
    }
    case 'ellipse': {
      const cx = read(attributes, 'cx');
      const cy = read(attributes, 'cy');
      const rx = read(attributes, 'rx');
      const ry = read(attributes, 'ry');
      if (cx === null || cy === null || rx === null || ry === null || rx <= 0 || ry <= 0) {
        return null;
      }
      return ellipsePath(cx, cy, rx, ry);
    }
    case 'rect': {
      const x = read(attributes, 'x');
      const y = read(attributes, 'y');
      const w = read(attributes, 'width');
      const h = read(attributes, 'height');
      // SVG: a missing rx or ry takes the other's value.
      const rxRaw = read(attributes, 'rx', Number.NaN) ?? Number.NaN;
      const ryRaw = read(attributes, 'ry', Number.NaN) ?? Number.NaN;
      const rx = Number.isNaN(rxRaw) ? (Number.isNaN(ryRaw) ? 0 : ryRaw) : rxRaw;
      const ry = Number.isNaN(ryRaw) ? rx : ryRaw;
      if (x === null || y === null || w === null || h === null || w <= 0 || h <= 0) return null;
      return rectPath(x, y, w, h, rx, ry);
    }
    case 'line': {
      const x1 = read(attributes, 'x1');
      const y1 = read(attributes, 'y1');
      const x2 = read(attributes, 'x2');
      const y2 = read(attributes, 'y2');
      if (x1 === null || y1 === null || x2 === null || y2 === null) return null;
      return `M${num(x1)} ${num(y1)}L${num(x2)} ${num(y2)}`;
    }
    case 'polyline':
      return pointsPath(attributes.points ?? '', false);
    case 'polygon':
      return pointsPath(attributes.points ?? '', true);
    default:
      return null;
  }
}

/** Path data for every visible node; unknown tags and the invisible bounding box are left out. */
export function nodesToPaths(nodes: readonly SvgNode[]): string[] {
  const paths: string[] = [];
  for (const [tag, attributes] of nodes) {
    if (attributes.stroke === 'none' && attributes.fill === 'none') continue;
    if (tag === 'path' && attributes.d === BOUNDING_BOX_PATH) continue;
    const path = nodeToPath(tag, attributes);
    if (path !== null && path !== '') paths.push(path);
  }
  return paths;
}
