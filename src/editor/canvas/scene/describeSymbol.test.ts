import { describe, expect, it } from 'vitest';
import { createSymbolElement } from '../../factories';
import { describeElement, NO_RESOURCE } from './describeElement';

const DRAWING = {
  source: 'tabler:box',
  label: 'Box',
  paths: ['M12 3l8 4.5', 'M12 12l0 9'],
  viewBox: 24,
  mode: 'stroke',
} as const;

const resources = { pixels: NO_RESOURCE };

describe('describeElement for a symbol', () => {
  it('draws one rounded stroked path per path, scaled from the view box to the size', () => {
    const element = { ...createSymbolElement({ width: 384, height: 600 }, DRAWING), size: 96 };
    const spec = describeElement(element, resources, { screen: false });
    expect(spec.nodes).toHaveLength(2);
    expect(spec.nodes[0]).toEqual({
      kind: 'path',
      config: {
        data: 'M12 3l8 4.5',
        scaleX: 4,
        scaleY: 4,
        fill: undefined,
        stroke: '#000000',
        strokeWidth: 2,
        lineCap: 'round',
        lineJoin: 'round',
      },
    });
  });

  it('fills a filled icon and draws white ink in white', () => {
    const element = {
      ...createSymbolElement({ width: 384, height: 600 }, { ...DRAWING, mode: 'fill' }),
      ink: 'white' as const,
    };
    const [node] = describeElement(element, resources, { screen: false }).nodes;
    expect(node?.kind === 'path' && node.config).toMatchObject({
      fill: '#FFFFFF',
      stroke: undefined,
      strokeWidth: 0,
    });
  });

  it('adds a hit frame the size of the symbol on screen only', () => {
    const element = createSymbolElement({ width: 384, height: 600 }, DRAWING);
    const onScreen = describeElement(element, resources, { screen: true });
    expect(onScreen.nodes).toHaveLength(3);
    expect(onScreen.nodes[0]).toMatchObject({
      kind: 'rect',
      config: { width: element.size, height: element.size },
    });
    expect(describeElement(element, resources, { screen: false }).nodes).toHaveLength(2);
  });
});
