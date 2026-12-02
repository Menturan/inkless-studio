/**
 * Builds `src/puzzles/nonogram/pictures.ts`: curated Tabler icons rasterised to 10 x 10 and
 * 15 x 15 bitmaps, kept only where a line solver solves them uniquely.
 *
 *   node scripts/nonogram-pictures.mjs            write the data module
 *   node scripts/nonogram-pictures.mjs --explore  print every candidate icon (no writing; set NAMES="heart star ...")
 *
 * Needs the dev dependency @resvg/resvg-js (MPL-2.0). Run it only when the picture list changes,
 * then format the output: npx prettier --write src/puzzles/nonogram/pictures.ts
 */
import { Resvg } from '@resvg/resvg-js';
import { readFileSync, writeFileSync } from 'node:fs';
import { isLineSolvable } from '../src/puzzles/nonogram/solver.ts';

const SIZES = [10, 15];
const RENDER = 480;
const OUTPUT = new URL('../src/puzzles/nonogram/pictures.ts', import.meta.url);

const filledNodes = JSON.parse(
  readFileSync(new URL('../node_modules/@tabler/icons/tabler-nodes-filled.json', import.meta.url)),
);
const outlineNodes = JSON.parse(
  readFileSync(new URL('../node_modules/@tabler/icons/tabler-nodes-outline.json', import.meta.url)),
);

/**
 * id, Tabler icon, style, sizes to try, English UI name, Swedish and English printed names.
 * The same id may appear twice (for example a filled icon at 10 and an outline icon at 15).
 */
const BOTH = [10, 15];
const PICTURES = [
  ['heart', 'heart', 'filled', BOTH, 'Heart', 'Hjärta', 'Heart'],
  ['star', 'star', 'filled', BOTH, 'Star', 'Stjärna', 'Star'],
  ['moon', 'moon', 'filled', [10], 'Moon', 'Måne', 'Moon'],
  ['sun', 'sun', 'filled', [10], 'Sun', 'Sol', 'Sun'],
  ['house', 'home', 'filled', BOTH, 'House', 'Hus', 'House'],
  ['bell', 'bell', 'filled', [10], 'Bell', 'Ringklocka', 'Bell'],
  ['bell', 'bell', 'outline', [15], 'Bell', 'Ringklocka', 'Bell'],
  ['key', 'key', 'filled', BOTH, 'Key', 'Nyckel', 'Key'],
  ['padlock', 'lock', 'filled', BOTH, 'Padlock', 'Hänglås', 'Padlock'],
  ['mushroom', 'mushroom', 'filled', [10], 'Mushroom', 'Svamp', 'Mushroom'],
  ['mushroom', 'mushroom', 'outline', [15], 'Mushroom', 'Svamp', 'Mushroom'],
  ['butterfly', 'butterfly', 'filled', BOTH, 'Butterfly', 'Fjäril', 'Butterfly'],
  ['flower', 'flower', 'filled', BOTH, 'Flower', 'Blomma', 'Flower'],
  ['cherries', 'cherry', 'filled', BOTH, 'Cherries', 'Körsbär', 'Cherries'],
  ['umbrella', 'umbrella', 'filled', BOTH, 'Umbrella', 'Paraply', 'Umbrella'],
  ['drop', 'droplet', 'filled', BOTH, 'Drop', 'Droppe', 'Drop'],
  ['smiley', 'mood-smile', 'filled', BOTH, 'Smiley', 'Smiley', 'Smiley'],
  ['alien', 'alien', 'filled', BOTH, 'Alien', 'Rymdvarelse', 'Alien'],
  ['paw', 'paw', 'filled', BOTH, 'Paw', 'Tass', 'Paw'],
  ['clock', 'clock', 'filled', BOTH, 'Clock', 'Klocka', 'Clock'],
  ['trophy', 'trophy', 'filled', BOTH, 'Trophy', 'Pokal', 'Trophy'],
  ['headphones', 'headphones', 'filled', BOTH, 'Headphones', 'Hörlurar', 'Headphones'],
  ['cat', 'cat', 'outline', BOTH, 'Cat', 'Katt', 'Cat'],
  ['dog', 'dog', 'outline', [15], 'Dog', 'Hund', 'Dog'],
  ['ghost', 'ghost', 'outline', BOTH, 'Ghost', 'Spöke', 'Ghost'],
  ['anchor', 'anchor', 'outline', BOTH, 'Anchor', 'Ankare', 'Anchor'],
  ['gift', 'gift', 'outline', BOTH, 'Gift', 'Present', 'Gift'],
  ['skull', 'skull', 'outline', BOTH, 'Skull', 'Dödskalle', 'Skull'],
  ['pig', 'pig', 'filled', BOTH, 'Pig', 'Gris', 'Pig'],
  ['spider', 'spider', 'filled', BOTH, 'Spider', 'Spindel', 'Spider'],
  ['beetle', 'bug', 'filled', BOTH, 'Beetle', 'Skalbagge', 'Beetle'],
  ['leaf', 'leaf', 'filled', BOTH, 'Leaf', 'Löv', 'Leaf'],
  ['shield', 'shield', 'filled', BOTH, 'Shield', 'Sköld', 'Shield'],
  ['queen', 'chess-queen', 'filled', BOTH, 'Chess queen', 'Schackdam', 'Chess queen'],
  ['bone', 'bone', 'filled', [15], 'Bone', 'Ben', 'Bone'],
  ['apple', 'apple', 'filled', [15], 'Apple', 'Äpple', 'Apple'],
  ['cake', 'cake', 'outline', [15], 'Cake', 'Tårta', 'Cake'],
  ['plane', 'plane', 'filled', [15], 'Plane', 'Flygplan', 'Plane'],
  ['bat', 'bat', 'outline', [15], 'Bat', 'Fladdermus', 'Bat'],
  ['camera', 'camera', 'outline', [15], 'Camera', 'Kamera', 'Camera'],
  ['tent', 'tent', 'outline', [15], 'Tent', 'Tält', 'Tent'],
  ['sailboat', 'sailboat', 'outline', [15], 'Sailboat', 'Segelbåt', 'Sailboat'],
  ['truck', 'truck', 'outline', [15], 'Truck', 'Lastbil', 'Truck'],
  ['book', 'book', 'outline', [15], 'Book', 'Bok', 'Book'],
  ['lamp', 'lamp', 'outline', [15], 'Lamp', 'Lampa', 'Lamp'],
  ['palette', 'palette', 'filled', [15], 'Palette', 'Palett', 'Palette'],
  ['mug', 'mug', 'outline', [15], 'Mug', 'Mugg', 'Mug'],
  ['bin', 'trash', 'outline', [15], 'Bin', 'Soptunna', 'Bin'],
  ['magnet', 'magnet', 'outline', [15], 'Magnet', 'Magnet', 'Magnet'],
  ['ufo', 'ufo', 'filled', [15], 'UFO', 'Flygande tefat', 'UFO'],
  ['tower', 'tower', 'outline', [15], 'Tower', 'Torn', 'Tower'],
  ['snowflake', 'snowflake', 'outline', [15], 'Snowflake', 'Snöflinga', 'Snowflake'],
];

function svgFor(icon, style, stroke) {
  const nodes = (style === 'filled' ? filledNodes : outlineNodes)[icon];
  if (nodes === undefined) return null;
  const body = nodes
    .map(([tag, attributes]) => {
      const attrs = Object.entries(attributes)
        .map(([key, value]) => `${key}="${String(value)}"`)
        .join(' ');
      return `<${tag} ${attrs}/>`;
    })
    .join('');
  const paint =
    style === 'filled'
      ? 'fill="#000"'
      : `fill="none" stroke="#000" stroke-width="${String(stroke)}" stroke-linecap="round" stroke-linejoin="round"`;
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" ${paint}>${body}</svg>`;
}

/** Coverage (0..1) of the icon at RENDER x RENDER pixels. */
function coverage(svg) {
  const image = new Resvg(svg, { fitTo: { mode: 'width', value: RENDER } }).render();
  const pixels = image.pixels;
  const cover = new Float32Array(RENDER * RENDER);
  for (let i = 0; i < cover.length; i++) cover[i] = (pixels[i * 4 + 3] ?? 0) / 255;
  return cover;
}

/** Cell coverage grid after stretching the icon's bounding box over n x n cells. */
function cellCoverage(cover, n) {
  let x0 = RENDER;
  let y0 = RENDER;
  let x1 = -1;
  let y1 = -1;
  for (let y = 0; y < RENDER; y++) {
    for (let x = 0; x < RENDER; x++) {
      if ((cover[y * RENDER + x] ?? 0) > 0.5) {
        x0 = Math.min(x0, x);
        x1 = Math.max(x1, x);
        y0 = Math.min(y0, y);
        y1 = Math.max(y1, y);
      }
    }
  }
  if (x1 < 0) return null;
  const width = x1 - x0 + 1;
  const height = y1 - y0 + 1;
  const aspect = width / height;
  if (aspect < 0.8 || aspect > 1.25) return null;
  const cells = [];
  for (let r = 0; r < n; r++) {
    const row = [];
    for (let c = 0; c < n; c++) {
      const xs = x0 + Math.floor((c * width) / n);
      const xe = x0 + Math.max(Math.floor(((c + 1) * width) / n), Math.floor((c * width) / n) + 1);
      const ys = y0 + Math.floor((r * height) / n);
      const ye =
        y0 + Math.max(Math.floor(((r + 1) * height) / n), Math.floor((r * height) / n) + 1);
      let sum = 0;
      let count = 0;
      for (let y = ys; y < ye; y++) {
        for (let x = xs; x < xe; x++) {
          sum += cover[y * RENDER + x] ?? 0;
          count++;
        }
      }
      row.push(sum / count);
    }
    cells.push(row);
  }
  return cells;
}

/** The first threshold that gives a recognisable (not too empty, not too full), solvable bitmap. */
function bitmapFor(cover, n) {
  const cells = cellCoverage(cover, n);
  if (cells === null) return null;
  for (const threshold of [0.5, 0.45, 0.55, 0.4, 0.6, 0.35, 0.65]) {
    const grid = cells.map((row) => row.map((value) => value >= threshold));
    const filled = grid.flat().filter(Boolean).length / (n * n);
    if (filled < 0.3 || filled > 0.75) continue;
    if (grid.some((row) => !row.includes(true))) continue;
    if (grid[0].map((_, c) => grid.every((row) => !row[c])).some(Boolean)) continue;
    if (isLineSolvable(grid)) return grid.map((row) => row.map((v) => (v ? '#' : '.')).join(''));
  }
  return null;
}

function show(id, bitmaps) {
  const rows = SIZES.map((n) => bitmaps[n]);
  const height = Math.max(...SIZES);
  console.log(`\n${id}`);
  for (let i = 0; i < height; i++) {
    console.log(rows.map((b, k) => (b?.[i] ?? ' '.repeat(SIZES[k])).padEnd(SIZES[k])).join('   '));
  }
}

function explore() {
  const wanted = (process.env.NAMES ?? '').split(/[ ,]+/).filter(Boolean);
  if (wanted.length === 0) throw new Error('Set NAMES to a list of Tabler icon names');
  for (const name of wanted) {
    for (const [style, stroke] of [
      ['filled', 0],
      ['outline', 2.4],
    ]) {
      const svg = svgFor(name, style, stroke);
      if (svg === null) continue;
      const cover = coverage(svg);
      const bitmaps = Object.fromEntries(SIZES.map((n) => [n, bitmapFor(cover, n)]));
      if (!bitmaps[10] && !bitmaps[15]) continue;
      show(`${name} [${style}]`, bitmaps);
    }
  }
}

function build() {
  const byId = new Map();
  for (const [id, icon, style, sizes, name, sv, en] of PICTURES) {
    const svg = svgFor(icon, style, 2.4);
    if (svg === null) throw new Error(`No icon ${icon}`);
    const cover = coverage(svg);
    const entry = byId.get(id) ?? { id, name, sv, en, bitmaps: {} };
    for (const n of sizes) {
      const bitmap = bitmapFor(cover, n);
      if (bitmap === null) console.log(`${id} ${style} ${String(n)}: dropped`);
      else entry.bitmaps[n] = bitmap;
    }
    byId.set(id, entry);
  }
  const entries = [...byId.values()].filter((entry) => Object.keys(entry.bitmaps).length > 0);
  for (const entry of entries) show(entry.id, entry.bitmaps);
  const lines = [
    '// Generated by scripts/nonogram-pictures.mjs from Tabler icons. Do not edit by hand.',
    "import type { NonogramPicture } from './pictureTypes';",
    '',
    'export const NONOGRAM_PICTURES: readonly NonogramPicture[] = [',
  ];
  for (const entry of entries) {
    lines.push('  {');
    lines.push(`    id: '${entry.id}',`);
    lines.push(`    name: '${entry.name}',`);
    lines.push(`    sv: '${entry.sv}',`);
    lines.push(`    en: '${entry.en}',`);
    lines.push('    bitmaps: {');
    for (const n of SIZES) {
      const bitmap = entry.bitmaps[n];
      if (bitmap)
        lines.push(`      ${String(n)}: [${bitmap.map((row) => `'${row}'`).join(', ')}],`);
    }
    lines.push('    },');
    lines.push('  },');
  }
  lines.push('];', '');
  writeFileSync(OUTPUT, lines.join('\n'));
  const count = (n) => entries.filter((e) => e.bitmaps[n]).length;
  console.log(
    `\nWrote ${String(entries.length)} pictures: ${String(count(10))} at 10, ${String(count(15))} at 15.`,
  );
}

if (process.argv.includes('--explore')) explore();
else build();
