/**
 * Bundled fonts (self-hosted, so the CSP needs no font host) and a loader that waits for them.
 * Only Latin subsets and the weights listed in `catalogue.ts` are imported, to keep the
 * service worker's precache small.
 */
import './inter-latin.css';
import '@fontsource/space-grotesk/latin-400.css';
import '@fontsource/space-grotesk/latin-700.css';
import '@fontsource/ibm-plex-mono/latin-400.css';
import '@fontsource/ibm-plex-mono/latin-700.css';
import '@fontsource/ibm-plex-mono/latin-400-italic.css';
import '@fontsource/playfair-display/latin-400.css';
import '@fontsource/playfair-display/latin-700.css';
import '@fontsource/playfair-display/latin-400-italic.css';
import '@fontsource/roboto-slab/latin-400.css';
import '@fontsource/roboto-slab/latin-700.css';
import '@fontsource/caveat/latin-400.css';
import '@fontsource/caveat/latin-700.css';
import '@fontsource/bebas-neue/latin-400.css';
import '@fontsource/vt323/latin-400.css';
import '@fontsource/permanent-marker/latin-400.css';
import '@fontsource/pacifico/latin-400.css';
import type { FONT_STYLES } from '../document/schema';
import { cssFontParts, fontFamilyOrFallback } from './catalogue';

type FontStyleName = (typeof FONT_STYLES)[number];

/**
 * Resolves when every family is loaded in every given style. Konva draws text on a canvas,
 * which does not wait for web fonts, so call this before rendering. Resolves at once where
 * the Font Loading API does not exist (jsdom).
 */
export async function ensureFontsLoaded(
  families: readonly string[],
  styles: readonly FontStyleName[] = ['normal'],
): Promise<void> {
  if (typeof document === 'undefined' || !('fonts' in document)) return;
  const wanted = new Set<string>();
  for (const family of families) {
    for (const style of styles) {
      const { weight, slant } = cssFontParts(style);
      wanted.add(`${slant} ${String(weight)} 16px "${fontFamilyOrFallback(family)}"`);
    }
  }
  await Promise.all([...wanted].map((font) => document.fonts.load(font)));
}
