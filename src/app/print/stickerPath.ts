import type { StickerOutline } from './buildPrintJob';

/** SVG path of one sticker's outline, in the raster's dot coordinates. */
export function stickerPath(outline: StickerOutline): string {
  const { x, y, width, height } = outline;
  const n = (value: number): string => String(value);
  if (outline.shape === 'circle') {
    const rx = width / 2;
    const ry = height / 2;
    const arc = `A${n(rx)} ${n(ry)} 0 1 0`;
    return `M${n(x)} ${n(y + ry)}${arc} ${n(x + width)} ${n(y + ry)}${arc} ${n(x)} ${n(y + ry)}Z`;
  }
  const r = outline.shape === 'rounded' ? Math.min(outline.cornerRadius, width / 2, height / 2) : 0;
  if (r <= 0) return `M${n(x)} ${n(y)}h${n(width)}v${n(height)}h${n(-width)}Z`;
  const [left, top, right, bottom] = [x, y, x + width, y + height];
  const corner = `A${n(r)} ${n(r)} 0 0 1`;
  return (
    `M${n(left + r)} ${n(top)}H${n(right - r)}${corner} ${n(right)} ${n(top + r)}` +
    `V${n(bottom - r)}${corner} ${n(right - r)} ${n(bottom)}` +
    `H${n(left + r)}${corner} ${n(left)} ${n(bottom - r)}` +
    `V${n(top + r)}${corner} ${n(left + r)} ${n(top)}Z`
  );
}
