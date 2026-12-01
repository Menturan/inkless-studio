/**
 * Outline icons used by the templates, as literal path data on a 24 × 24 box, so no icon set
 * lands in the main bundle. Copied from Tabler Icons (https://tabler.io/icons, MIT license,
 * node file tabler-nodes-outline.json); the key names the source icon.
 */
export interface TemplateIcon {
  /** Tabler icon name, stored in the symbol element as `tabler:<name>`. */
  name: string;
  paths: readonly string[];
}

export const ICONS = {
  bowl: {
    name: 'bowl',
    paths: [
      'M4 8h16a1 1 0 0 1 1 1v.5c0 1.5 -2.517 5.573 -4 6.5v1a1 1 0 0 1 -1 1h-8a1 1 0 0 1 -1 -1v-1c-1.687 -1.054 -4 -5 -4 -6.5v-.5a1 1 0 0 1 1 -1',
    ],
  },
  star: {
    name: 'star',
    paths: [
      'M12 17.75l-6.172 3.245l1.179 -6.873l-5 -4.867l6.9 -1l3.086 -6.253l3.086 6.253l6.9 1l-5 4.867l1.179 6.873l-6.158 -3.245',
    ],
  },
  box: {
    name: 'box',
    paths: [
      'M12 3l8 4.5l0 9l-8 4.5l-8 -4.5l0 -9l8 -4.5',
      'M12 12l8 -4.5',
      'M12 12l0 9',
      'M12 12l-8 -4.5',
    ],
  },
  plug: {
    name: 'plug',
    paths: [
      'M9.785 6l8.215 8.215l-2.054 2.054a5.81 5.81 0 1 1 -8.215 -8.215l2.054 -2.054',
      'M4 20l3.5 -3.5',
      'M15 4l-3.5 3.5',
      'M20 9l-3.5 3.5',
    ],
  },
  glass: {
    name: 'glass',
    paths: [
      'M8 21h8',
      'M12 16v5',
      'M17 5l1 6c0 3.012 -2.686 5 -6 5s-6 -1.988 -6 -5l1 -6',
      'M7 5a5 2 0 1 0 10 0a5 2 0 1 0 -10 0',
    ],
  },
  arrowUp: {
    name: 'arrow-up',
    paths: ['M12 5l0 14', 'M18 11l-6 -6', 'M6 11l6 -6'],
  },
  leaf: {
    name: 'leaf',
    paths: [
      'M5 21c.5 -4.5 2.5 -8 7 -10',
      'M9 18c6.218 0 10.5 -3.288 11 -12v-2h-4.014c-9 0 -11.986 4 -12 9c0 1 0 3 2 5h3l.014 0',
    ],
  },
  gift: {
    name: 'gift',
    paths: [
      'M3 9a1 1 0 0 1 1 -1h16a1 1 0 0 1 1 1v2a1 1 0 0 1 -1 1h-16a1 1 0 0 1 -1 -1l0 -2',
      'M12 8l0 13',
      'M19 12v7a2 2 0 0 1 -2 2h-10a2 2 0 0 1 -2 -2v-7',
      'M7.5 8a2.5 2.5 0 0 1 0 -5a4.8 8 0 0 1 4.5 5a4.8 8 0 0 1 4.5 -5a2.5 2.5 0 0 1 0 5',
    ],
  },
  heart: {
    name: 'heart',
    paths: ['M19.5 12.572l-7.5 7.428l-7.5 -7.428a5 5 0 1 1 7.5 -6.566a5 5 0 1 1 7.5 6.572'],
  },
} as const satisfies Record<string, TemplateIcon>;

export type IconKey = keyof typeof ICONS;
