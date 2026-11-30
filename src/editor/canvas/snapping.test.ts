import { describe, expect, it } from 'vitest';
import { snapBox, type SnapOptions } from './snapping';

const base: SnapOptions = {
  enabled: true,
  thresholdDots: 6,
  page: { width: 384, height: 500 },
  band: null,
  others: [],
};

describe('snapBox', () => {
  it('snaps an edge to the page edge', () => {
    const result = snapBox({ x: 4, y: 100, width: 50, height: 50 }, base);
    expect(result.dx).toBe(-4);
    expect(result.guides).toContainEqual({ orientation: 'vertical', position: 0 });
  });

  it('snaps the centre to the page centre on both axes', () => {
    const result = snapBox({ x: 192 - 25 + 3, y: 250 - 25 - 2, width: 50, height: 50 }, base);
    expect(result).toMatchObject({ dx: -3, dy: 2 });
    expect(result.guides).toHaveLength(2);
  });

  it('does nothing outside the threshold', () => {
    const result = snapBox({ x: 20, y: 100, width: 50, height: 50 }, base);
    expect(result).toEqual({ dx: 0, dy: 0, guides: [] });
  });

  it('snaps to the edges of the printable band inside the page', () => {
    const options = { ...base, page: { width: 456, height: 200 }, band: { left: 36, width: 384 } };
    const result = snapBox({ x: 39, y: 60, width: 40, height: 40 }, options);
    expect(result.dx).toBe(-3);
    expect(result.guides).toContainEqual({ orientation: 'vertical', position: 36 });
  });

  it('ignores band edges that lie outside the page', () => {
    const options = { ...base, page: { width: 300, height: 200 }, band: { left: -42, width: 384 } };
    expect(snapBox({ x: 100, y: 60, width: 40, height: 40 }, options).dx).toBe(0);
  });

  it('snaps to other elements edges and centres', () => {
    const options = { ...base, others: [{ x: 100, y: 300, width: 80, height: 40 }] };
    const edge = snapBox({ x: 183, y: 10, width: 40, height: 40 }, options);
    expect(edge.dx).toBe(-3);
    const centre = snapBox({ x: 120 - 20 + 2, y: 10, width: 40, height: 40 }, options);
    expect(centre.dx).toBe(-2);
  });

  it('picks the closest target', () => {
    const options = { ...base, others: [{ x: 5, y: 300, width: 10, height: 10 }] };
    expect(snapBox({ x: 2, y: 10, width: 40, height: 40 }, options).dx).toBe(-2);
  });

  it('does nothing when disabled', () => {
    const result = snapBox({ x: 2, y: 2, width: 50, height: 50 }, { ...base, enabled: false });
    expect(result).toEqual({ dx: 0, dy: 0, guides: [] });
  });
});
