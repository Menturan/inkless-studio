import { describe, expect, it } from 'vitest';
import { paperWidthSpan } from './paperWidthSpan';
import { fitViewport } from './viewport';

const VIEW = { scale: 0.5, x: 100, y: 60 };

describe('paperWidthSpan', () => {
  it('reaches from paper edge to paper edge, centred on the print area', () => {
    // 57 mm = 456 dots: 36 dots (18 px) outside the 384-dot print area on each side.
    expect(paperWidthSpan(VIEW, 384, 57, 8)).toEqual({
      left: 82,
      right: 310,
      y: 20,
      label: '57 mm',
    });
  });

  it('follows the roll', () => {
    const span = paperWidthSpan(VIEW, 384, 56, 8);
    expect([span.left, span.right, span.label]).toEqual([84, 308, '56 mm']);
  });

  it('lies inside the print area for a paper narrower than it', () => {
    const span = paperWidthSpan(VIEW, 384, 40, 8);
    expect([span.left, span.right]).toEqual([116, 276]);
  });

  it('shows at most one decimal', () => {
    expect(paperWidthSpan(VIEW, 384, 57.5, 8).label).toBe('57.5 mm');
  });

  it('stays on the canvas when a long page is fitted', () => {
    const view = fitViewport({ width: 375, height: 400 }, { width: 384, height: 4000 });
    expect(paperWidthSpan(view, 384, 57, 8).y).toBeGreaterThanOrEqual(10);
  });
});
