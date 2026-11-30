import type { DocFormat } from '../../document/schema';
import { dotsToMm } from '../../media/geometry';

function mm(value: number): string {
  return String(Math.round(value * 10) / 10);
}

/** "Strip 142 mm", "Banner 310 mm" or "Label 57 × 25 mm". */
export function describeFormat(format: DocFormat): string {
  switch (format.kind) {
    case 'strip':
      return `Strip ${mm(dotsToMm(format.lengthDots))} mm`;
    case 'banner':
      return `Banner ${mm(dotsToMm(format.lengthDots))} mm`;
    case 'label':
      return `Label ${mm(format.widthMm)} × ${mm(format.heightMm)} mm`;
  }
}
