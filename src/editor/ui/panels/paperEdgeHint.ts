import { dotsToMm, paperEdgeDots } from '../../../media/geometry';

/** Explains the striped paper edges; `n` is the width of one edge in mm, to one decimal. */
export function paperEdgeHint(paperWidthMm: number): string {
  const edgeMm = Number(dotsToMm(paperEdgeDots(paperWidthMm)).toFixed(1));
  if (edgeMm === 0) return 'This paper is no wider than the print area, so there are no edges.';
  return `The striped edges are paper the printer can't reach: ${String(edgeMm)} mm on each side. Add your own roll width under Settings › Paper rolls.`;
}
