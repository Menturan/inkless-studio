/**
 * Development-time script: builds `src/puzzles/dot-to-dot/pictures.ts` from Tabler outline icons
 * whose main shape is one continuous closed outline. Run with `node scripts/generate-dot-to-dot-pictures.mjs`
 * (then `npx prettier --write src/puzzles/dot-to-dot/pictures.ts`). Nothing here runs in the app.
 *
 * For each picture: the longest closed subpath becomes the outline (clockwise, starting at its top
 * point, sampled evenly plus its corners); every other subpath becomes a detail stroke that is
 * printed as-is. Coordinates are scaled into a 0..1 square, centred, aspect ratio kept.
 */
import { readFileSync, writeFileSync } from 'node:fs';
import { flattenPath } from './flattenPath.mjs';

/** [id, tabler icon, English UI name, Swedish printed name, English printed name] */
const PICTURES = [
  ['heart', 'heart', 'Heart', 'Hjärta', 'Heart'],
  ['star', 'star', 'Star', 'Stjärna', 'Star'],
  ['moon', 'moon', 'Moon', 'Måne', 'Moon'],
  ['cloud', 'cloud', 'Cloud', 'Moln', 'Cloud'],
  ['leaf', 'leaf', 'Leaf', 'Löv', 'Leaf'],
  ['apple', 'apple', 'Apple', 'Äpple', 'Apple'],
  ['drop', 'droplet', 'Drop', 'Droppe', 'Drop'],
  ['ghost', 'ghost', 'Ghost', 'Spöke', 'Ghost'],
  ['cat', 'cat', 'Cat', 'Katt', 'Cat'],
  ['bone', 'bone', 'Bone', 'Ben', 'Bone'],
  ['key', 'key', 'Key', 'Nyckel', 'Key'],
  ['flower', 'flower', 'Flower', 'Blomma', 'Flower'],
  ['airplane', 'plane', 'Airplane', 'Flygplan', 'Airplane'],
  ['rocket', 'rocket', 'Rocket', 'Raket', 'Rocket'],
  ['crown', 'crown', 'Crown', 'Krona', 'Crown'],
  ['shirt', 'shirt', 'T-shirt', 'T-shirt', 'T-shirt'],
  ['egg', 'egg', 'Egg', 'Ägg', 'Egg'],
  ['pig', 'pig', 'Pig', 'Gris', 'Pig'],
  ['mushroom', 'mushroom', 'Mushroom', 'Svamp', 'Mushroom'],
  ['umbrella', 'umbrella', 'Umbrella', 'Paraply', 'Umbrella'],
  ['diamond', 'diamond', 'Diamond', 'Diamant', 'Diamond'],
  ['bell', 'bell', 'Bell', 'Klocka', 'Bell'],
];

const DENSE_POINTS = 100;
const CORNER_DEGREES = 32;

const nodes = JSON.parse(
  readFileSync(
    new URL('../node_modules/@tabler/icons/tabler-nodes-outline.json', import.meta.url),
    'utf8',
  ),
);

const dist = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1]);
const length = (points) => points.slice(1).reduce((sum, p, i) => sum + dist(points[i], p), 0);

function circle(cx, cy, r) {
  const points = [];
  for (let i = 0; i < 16; i++) {
    const t = (i / 16) * 2 * Math.PI;
    points.push([cx + r * Math.cos(t), cy + r * Math.sin(t)]);
  }
  points.push(points[0]);
  return { points, closed: true };
}

function subpathsOf(icon) {
  const result = [];
  for (const [tag, attributes] of nodes[icon]) {
    if (tag === 'path') result.push(...flattenPath(attributes.d));
    else if (tag === 'circle') result.push(circle(+attributes.cx, +attributes.cy, +attributes.r));
    else throw new Error(`${icon}: unsupported tag ${tag}`);
  }
  return result.map((s) => {
    const closed = s.closed || dist(s.points[0], s.points.at(-1)) < 0.05;
    return { points: s.points, closed };
  });
}

function signedArea(points) {
  let area = 0;
  for (let i = 0; i < points.length; i++) {
    const [x1, y1] = points[i];
    const [x2, y2] = points[(i + 1) % points.length];
    area += x1 * y2 - x2 * y1;
  }
  return area / 2;
}

/** Evenly spaced points along a closed polyline, plus its sharp corners, in path order. */
function dense(points) {
  const ring = points.slice(0, -1);
  const corners = new Set();
  ring.forEach((p, i) => {
    const a = ring[(i + ring.length - 1) % ring.length];
    const b = ring[(i + 1) % ring.length];
    const v1 = [p[0] - a[0], p[1] - a[1]];
    const v2 = [b[0] - p[0], b[1] - p[1]];
    const cos = (v1[0] * v2[0] + v1[1] * v2[1]) / (Math.hypot(...v1) * Math.hypot(...v2) || 1);
    if ((Math.acos(Math.max(-1, Math.min(1, cos))) * 180) / Math.PI > CORNER_DEGREES)
      corners.add(i);
  });
  const closedRing = [...ring, ring[0]];
  const total = length(closedRing);
  const step = total / DENSE_POINTS;
  const samples = [];
  let travelled = 0;
  let next = 0;
  for (let i = 0; i < closedRing.length - 1; i++) {
    const a = closedRing[i];
    const b = closedRing[i + 1];
    const segment = dist(a, b);
    if (corners.has(i)) samples.push({ at: travelled, p: a, corner: true });
    while (next <= travelled + segment && next < total - step / 2) {
      const t = segment === 0 ? 0 : (next - travelled) / segment;
      if (next > travelled)
        samples.push({
          at: next,
          p: [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t],
          corner: false,
        });
      next += step;
    }
    travelled += segment;
  }
  if (!corners.has(0)) samples.unshift({ at: 0, p: ring[0], corner: false });
  samples.sort((a, b) => a.at - b.at);
  // Drop samples that sit almost on top of the previous one; a corner always wins over an even sample.
  const kept = [];
  for (const s of samples) {
    const last = kept.at(-1);
    if (last !== undefined && dist(last.p, s.p) < step * 0.25) {
      if (s.corner && !last.corner) kept[kept.length - 1] = s;
      continue;
    }
    kept.push(s);
  }
  return kept.map((s) => s.p);
}

/** Ramer-Douglas-Peucker for an open polyline. */
function simplify(points, tolerance) {
  if (points.length < 3) return points;
  const [first, last] = [points[0], points.at(-1)];
  let worst = -1;
  let worstDistance = 0;
  for (let i = 1; i < points.length - 1; i++) {
    const p = points[i];
    const dx = last[0] - first[0];
    const dy = last[1] - first[1];
    const d =
      dx === 0 && dy === 0
        ? dist(p, first)
        : Math.abs(dy * p[0] - dx * p[1] + last[0] * first[1] - last[1] * first[0]) /
          Math.hypot(dx, dy);
    if (d > worstDistance) {
      worstDistance = d;
      worst = i;
    }
  }
  if (worstDistance <= tolerance) return [first, last];
  return [
    ...simplify(points.slice(0, worst + 1), tolerance).slice(0, -1),
    ...simplify(points.slice(worst), tolerance),
  ];
}

const pictures = PICTURES.map(([id, icon, name, sv, en]) => {
  const subs = subpathsOf(icon).sort((a, b) => length(b.points) - length(a.points));
  const main = subs[0];
  if (!main.closed) throw new Error(`${id}: main outline is not closed`);
  let outline = dense(main.points);
  if (signedArea(outline) < 0) outline.reverse();
  // Start at the top point.
  let top = 0;
  outline.forEach((p, i) => {
    const t = outline[top];
    if (p[1] < t[1] - 1e-6 || (Math.abs(p[1] - t[1]) < 1e-6 && p[0] < t[0])) top = i;
  });
  outline = [...outline.slice(top), ...outline.slice(0, top)];
  const details = [];
  for (const sub of subs.slice(1)) {
    const points =
      sub.points.length > 1 && length(sub.points) < 0.1
        ? circle(sub.points[0][0], sub.points[0][1], 0.4).points
        : sub.points;
    details.push(simplify(points, 0.03));
  }
  const all = [...outline, ...details.flat()];
  const xs = all.map((p) => p[0]);
  const ys = all.map((p) => p[1]);
  const [minX, maxX, minY, maxY] = [
    Math.min(...xs),
    Math.max(...xs),
    Math.min(...ys),
    Math.max(...ys),
  ];
  const scale = 1 / Math.max(maxX - minX, maxY - minY);
  const offsetX = (1 - (maxX - minX) * scale) / 2;
  const offsetY = (1 - (maxY - minY) * scale) / 2;
  const fit = (p) => [
    Math.round(((p[0] - minX) * scale + offsetX) * 1000) / 1000,
    Math.round(((p[1] - minY) * scale + offsetY) * 1000) / 1000,
  ];
  return { id, name, sv, en, outline: outline.map(fit), details: details.map((d) => d.map(fit)) };
});

const points = (list) => `[${list.map((p) => `[${p[0]}, ${p[1]}]`).join(', ')}]`;
let out = `// Generated by scripts/generate-dot-to-dot-pictures.mjs from the Tabler outline icons (MIT). Do not edit by hand.\nimport type { DotPicture } from './picture';\n\nexport const DOT_PICTURES: readonly DotPicture[] = [\n`;
for (const p of pictures) {
  out += `  {\n    id: '${p.id}',\n    name: '${p.name}',\n    printedName: { sv: '${p.sv}', en: '${p.en}' },\n    outline: ${points(p.outline)},\n    details: [${p.details.map(points).join(', ')}],\n  },\n`;
}
out += '];\n';
writeFileSync(new URL('../src/puzzles/dot-to-dot/pictures.ts', import.meta.url), out);
console.log(pictures.map((p) => `${p.id}:${p.outline.length}+${p.details.length}`).join(' '));
