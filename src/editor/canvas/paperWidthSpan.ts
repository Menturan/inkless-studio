import { pageToScreen, type Viewport } from './viewport';

/** How far above the page the line is drawn: clear of the ruler's numbers, inside the fit's space. */
const OFFSET_PX = 40;

export interface PaperWidthSpan {
  /** Screen position of the paper's left and right edge. */
  left: number;
  right: number;
  y: number;
  label: string;
}

/** Where the paper width is drawn above a strip: the paper lies centred on the print area. */
export function paperWidthSpan(
  viewport: Viewport,
  pageWidthDots: number,
  paperWidthMm: number,
  dotsPerMm: number,
): PaperWidthSpan {
  const paperDots = paperWidthMm * dotsPerMm;
  const start = pageToScreen(viewport, { x: (pageWidthDots - paperDots) / 2, y: 0 });
  return {
    left: start.x,
    right: start.x + paperDots * viewport.scale,
    y: start.y - OFFSET_PX,
    label: `${String(Number(paperWidthMm.toFixed(1)))} mm`,
  };
}
