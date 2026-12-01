import type { DocFormat } from '../../document/schema';
import { dotsToMm } from '../../media/geometry';

function mm(value: number): string {
  return String(Math.round(value * 10) / 10);
}

/** "57 × 25 mm", "Ø 30 mm", "Strip 80 mm" or "Banner 175 mm". */
export function templateSize(format: DocFormat): string {
  switch (format.kind) {
    case 'strip':
      return `Strip ${mm(dotsToMm(format.lengthDots))} mm`;
    case 'banner':
      return `Banner ${mm(dotsToMm(format.lengthDots))} mm`;
    case 'label':
      return format.shape === 'circle'
        ? `Ø ${mm(format.widthMm)} mm`
        : `${mm(format.widthMm)} × ${mm(format.heightMm)} mm`;
  }
}
