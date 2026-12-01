/**
 * On-demand font loading. Fonts are self-hosted (the CSP needs no font host); a font's CSS (only the
 * Latin subset and the weights listed in `catalogue.ts`) is imported the first time the font is
 * needed, so the start-up bundle carries none of them. The service worker precaches the bundled
 * fonts and caches any other font file when it is first used (`sw/sw.ts`).
 */
import type { FONT_STYLES } from '../document/schema';
import { cssFontParts, FONT_CATALOGUE, fontFamilyOrFallback, type FontEntry } from './catalogue';
import { FONT_LOADERS } from './loaders';
import { EMOJI_FONT_FAMILY } from './stack';

type FontStyleName = (typeof FONT_STYLES)[number];

/** Loaded (or loading) font CSS by face key, so each face is imported once. */
const imported = new Map<string, Promise<unknown>>();

function importFace(key: string): Promise<unknown> {
  const loader = FONT_LOADERS[key];
  if (loader === undefined) return Promise.resolve();
  let pending = imported.get(key);
  if (pending === undefined) {
    pending = loader().catch((error: unknown) => {
      // Forget the failure so a later call can try again.
      imported.delete(key);
      throw error;
    });
    imported.set(key, pending);
  }
  return pending;
}

/** The loadable weight closest to the wanted one (a missing bold is synthesised by the browser). */
function nearestWeight(entry: FontEntry, wanted: number): number {
  return entry.weights.reduce(
    (best, weight) => (Math.abs(weight - wanted) < Math.abs(best - wanted) ? weight : best),
    entry.weights[0] ?? 400,
  );
}

function faceKeys(entry: FontEntry, weight: number, slant: 'normal' | 'italic'): string[] {
  const real = nearestWeight(entry, weight);
  const keys = [`${entry.id}:${String(real)}:normal`];
  if (slant === 'italic' && entry.italic) keys.push(`${entry.id}:${String(real)}:italic`);
  return keys;
}

/**
 * Resolves when every family is loaded in every given style (and the emoji font, so emoji in any
 * text print in black and white). Konva draws text on a canvas, which does not wait for web fonts,
 * so call this before rendering. Pass the `text` that will be drawn to also fetch the emoji glyphs
 * it contains. Resolves at once where the Font Loading API does not exist (jsdom). A font file that
 * cannot be fetched (offline, never used before) leaves the browser's fallback font in place.
 */
export async function ensureFontsLoaded(
  families: readonly string[],
  styles: readonly FontStyleName[] = ['normal'],
  text?: string,
): Promise<void> {
  if (typeof document === 'undefined' || !('fonts' in document)) return;
  const wanted = new Set<string>();
  const faces = new Set<string>(['noto-emoji:400:normal']);
  for (const family of families) {
    const resolved = fontFamilyOrFallback(family);
    const entry = FONT_CATALOGUE.find((font) => font.family === resolved);
    for (const style of styles) {
      const { weight, slant } = cssFontParts(style);
      wanted.add(`${slant} ${String(weight)} 16px "${resolved}"`);
      if (entry !== undefined) {
        for (const key of faceKeys(entry, weight, slant)) faces.add(key);
      }
    }
  }
  await Promise.all([...faces].map(importFace));
  const loads = [...wanted].map((font) => document.fonts.load(font));
  loads.push(document.fonts.load(`normal 400 16px "${EMOJI_FONT_FAMILY}"`, text));
  await Promise.allSettled(loads);
}
