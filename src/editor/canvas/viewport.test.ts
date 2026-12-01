import { describe, expect, it } from 'vitest';
import { fitViewport, RULER_SPACE } from './viewport';

describe('fitViewport', () => {
  it('fits the page width into the container minus padding, centred', () => {
    const view = fitViewport({ width: 448, height: 2000 }, { width: 400, height: 100 });
    expect(view.scale).toBe(1);
    expect(view.x).toBe(24);
    const narrow = fitViewport({ width: 248, height: 2000 }, { width: 400, height: 100 });
    expect(narrow.scale).toBe(0.5);
    expect(narrow.x).toBe(24);
  });

  it('counts the margin on both sides toward the width', () => {
    const view = fitViewport({ width: 448, height: 2000 }, { width: 300, height: 100 }, 0, {
      x: 50,
      y: 0,
    });
    // 400 dots wide with margins into 400 px.
    expect(view.scale).toBe(1);
    expect(view.x).toBe(74);
    const tight = fitViewport({ width: 448, height: 2000 }, { width: 400, height: 100 }, 0, {
      x: 100,
      y: 0,
    });
    expect(tight.scale).toBeCloseTo(400 / 600);
  });

  it('keeps the vertical margin above the page and counts it toward the height', () => {
    const view = fitViewport({ width: 1000, height: 500 }, { width: 100, height: 100 }, 0, {
      x: 0,
      y: 40,
    });
    // Page plus margins is 180 tall: free = 500 - 30 - 180 = 290, centred at 145, + margin.
    expect(view.y).toBe(RULER_SPACE + 145 + 40);
    const crowded = fitViewport({ width: 1000, height: 120 }, { width: 100, height: 100 }, 0, {
      x: 0,
      y: 40,
    });
    expect(crowded.y).toBe(RULER_SPACE + 24 + 40);
  });

  it('behaves as before without a margin', () => {
    const view = fitViewport({ width: 1000, height: 500 }, { width: 100, height: 100 }, 20);
    expect(view.y).toBe(RULER_SPACE + (500 - 20 - RULER_SPACE - 100) / 2);
  });
});
