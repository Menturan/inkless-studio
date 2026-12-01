export interface Viewport {
  /** Screen pixels per dot. */
  scale: number;
  /** Screen position of the page's top-left corner. */
  x: number;
  y: number;
}

export const MIN_SCALE = 0.1;
export const MAX_SCALE = 8;
/** Largest scale "fit" chooses: 1 screen pixel per dot. */
const MAX_FIT_SCALE = 1;
/** Space kept above the page for the ruler. */
export const RULER_SPACE = 30;
const FIT_PADDING = 24;

/** Space around the page in dots, on each side. */
export interface Margin {
  x: number;
  y: number;
}
const NO_MARGIN: Margin = { x: 0, y: 0 };

interface Size {
  width: number;
  height: number;
}

export function clampScale(scale: number): number {
  return Math.min(MAX_SCALE, Math.max(MIN_SCALE, scale));
}

/**
 * The page as wide as the container allows (centred, vertically centred when it fits).
 * `bottomInset` keeps that many pixels at the bottom free (for floating controls).
 * `margin` (dots) is kept free on each side of the page, horizontally (`x`) and vertically (`y`),
 * and counts toward the fit.
 */
export function fitViewport(
  container: Size,
  page: Size,
  bottomInset = 0,
  margin: Margin = NO_MARGIN,
): Viewport {
  const width = Math.max(1, container.width - 2 * FIT_PADDING);
  const scale = Math.min(MAX_FIT_SCALE, clampScale(width / (page.width + 2 * margin.x)));
  const pageHeight = (page.height + 2 * margin.y) * scale;
  const free = container.height - bottomInset - RULER_SPACE - pageHeight;
  return {
    scale,
    x: (container.width - page.width * scale) / 2,
    y: RULER_SPACE + (free > 2 * FIT_PADDING ? free / 2 : FIT_PADDING) + margin.y * scale,
  };
}

/** Zooms by `factor` keeping the page point under `anchor` (screen position) fixed. */
export function zoomAt(
  viewport: Viewport,
  factor: number,
  anchor: { x: number; y: number },
): Viewport {
  const scale = clampScale(viewport.scale * factor);
  const ratio = scale / viewport.scale;
  return {
    scale,
    x: anchor.x - (anchor.x - viewport.x) * ratio,
    y: anchor.y - (anchor.y - viewport.y) * ratio,
  };
}

export function pageToScreen(viewport: Viewport, point: { x: number; y: number }) {
  return { x: viewport.x + point.x * viewport.scale, y: viewport.y + point.y * viewport.scale };
}

export function screenToPage(viewport: Viewport, point: { x: number; y: number }) {
  return {
    x: (point.x - viewport.x) / viewport.scale,
    y: (point.y - viewport.y) / viewport.scale,
  };
}
