/**
 * Fonts precached for offline use (the best fonts for thermal paper, the fonts the templates use and the
 * emoji font). Every other font is cached the first time it is used. Standalone, because
 * `vite.config.ts` reads it too.
 */
export const BUNDLED_FONT_IDS: readonly string[] = [
  'inter',
  'archivo-black',
  'rubik',
  'atkinson-hyperlegible',
  'lexend',
  'bebas-neue',
  'oswald',
  'fredoka',
  'montserrat',
  'roboto-condensed',
  'alfa-slab-one',
  'patrick-hand',
  'space-grotesk',
  'ibm-plex-mono',
  'roboto-slab',
  'playfair-display',
  'caveat',
  'pacifico',
  'permanent-marker',
  'vt323',
  'noto-emoji',
];
