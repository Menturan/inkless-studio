import { describe, expect, it } from 'vitest';
import { nodesToPaths, svgNodesSchema } from './nodesToPaths';

describe('nodesToPaths', () => {
  it('keeps path data as it is', () => {
    expect(nodesToPaths([['path', { d: 'M3 7a2 2 0 0 1 2 -2' }]])).toEqual(['M3 7a2 2 0 0 1 2 -2']);
  });

  it('skips the invisible bounding box and unseen nodes', () => {
    expect(
      nodesToPaths([
        ['path', { d: 'M0 0h24v24H0z', stroke: 'none', fill: 'none' }],
        ['path', { d: 'M0 0h24v24H0z' }],
        ['path', { d: 'M1 1l2 2', stroke: 'none', fill: 'none' }],
        ['path', { d: 'M5 5l2 2' }],
        ['g', {}],
      ]),
    ).toEqual(['M5 5l2 2']);
  });

  it('keeps a filled path that has no stroke', () => {
    expect(
      nodesToPaths([['path', { d: 'M1 1h2v2z', fill: 'currentColor', stroke: 'none' }]]),
    ).toEqual(['M1 1h2v2z']);
  });

  it('converts a circle to two arcs', () => {
    expect(nodesToPaths([['circle', { cx: '12', cy: '12', r: '3' }]])).toEqual([
      'M9 12a3 3 0 1 0 6 0a3 3 0 1 0 -6 0z',
    ]);
  });

  it('converts an ellipse', () => {
    expect(nodesToPaths([['ellipse', { cx: '10', cy: '5', rx: '4', ry: '2' }]])).toEqual([
      'M6 5a4 2 0 1 0 8 0a4 2 0 1 0 -8 0z',
    ]);
  });

  it('converts a plain rect and a rounded one', () => {
    expect(nodesToPaths([['rect', { x: '2', y: '3', width: '10', height: '6' }]])).toEqual([
      'M2 3h10v6h-10z',
    ]);
    expect(nodesToPaths([['rect', { x: '2', y: '3', width: '10', height: '6', rx: '2' }]])).toEqual(
      ['M4 3h6a2 2 0 0 1 2 2v2a2 2 0 0 1 -2 2h-6a2 2 0 0 1 -2 -2v-2a2 2 0 0 1 2 -2z'],
    );
  });

  it('clamps the corner radius to half the side', () => {
    const [path] = nodesToPaths([['rect', { x: '0', y: '0', width: '4', height: '10', rx: '9' }]]);
    expect(path?.startsWith('M2 0h0a2 5 ')).toBe(true);
  });

  it('converts a line, a polyline and a polygon', () => {
    expect(nodesToPaths([['line', { x1: '1', y1: '2', x2: '3', y2: '4' }]])).toEqual(['M1 2L3 4']);
    expect(nodesToPaths([['polyline', { points: '1,2 3,4 5,6' }]])).toEqual(['M1 2L3 4L5 6']);
    expect(nodesToPaths([['polygon', { points: '0 0 4 0 2 3' }]])).toEqual(['M0 0L4 0L2 3z']);
  });

  it('drops nodes with unusable numbers', () => {
    expect(
      nodesToPaths([
        ['circle', { cx: 'x', cy: '1', r: '2' }],
        ['circle', { cx: '1', cy: '1', r: '0' }],
        ['polyline', { points: '1 2 3' }],
      ]),
    ).toEqual([]);
  });

  it('parses the tabler node format', () => {
    expect(svgNodesSchema.safeParse([['path', { d: 'M1 1' }]]).success).toBe(true);
    expect(svgNodesSchema.safeParse([['path', { d: 5 }]]).success).toBe(false);
  });
});
