import { describe, expect, it } from 'vitest';
import { symbolElementSchema } from '../../document/schema';
import { drawIcon, iconLabel, loadIconNodes, loadIcons } from './catalogue';
import type { IconStyle } from './types';

describe('iconLabel', () => {
  it('makes a readable name', () => {
    expect(iconLabel('box')).toBe('Box');
    expect(iconLabel('building-store')).toBe('Building store');
  });
});

describe('the bundled tabler icons', () => {
  it.each<IconStyle>(['outline', 'filled'])(
    'every %s icon becomes a drawing the document accepts',
    async (style) => {
      const [icons, nodes] = await Promise.all([loadIcons(), loadIconNodes(style)]);
      const candidates = icons.filter((icon) => style === 'outline' || icon.hasFilled);
      expect(candidates.length).toBeGreaterThan(1000);
      const rejected: string[] = [];
      for (const icon of candidates) {
        const drawing = drawIcon(nodes, icon, style);
        const valid =
          drawing !== undefined &&
          symbolElementSchema.safeParse({
            id: 'x',
            name: drawing.label,
            x: 0,
            y: 0,
            rotation: 0,
            locked: false,
            hidden: false,
            type: 'symbol',
            ...drawing,
            strokeWidth: 2,
            ink: 'black',
            size: 100,
          }).success;
        if (!valid) rejected.push(icon.name);
      }
      expect(rejected).toEqual([]);
    },
    30_000,
  );

  it('names the drawing after the style and the icon', async () => {
    const [icons, nodes] = await Promise.all([loadIcons(), loadIconNodes('filled')]);
    const heart = icons.find((icon) => icon.name === 'heart');
    expect(heart && drawIcon(nodes, heart, 'filled')).toMatchObject({
      source: 'tabler-filled:heart',
      mode: 'fill',
    });
  });
});
