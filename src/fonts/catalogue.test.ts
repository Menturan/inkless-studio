import { describe, expect, it } from 'vitest';
import { BUNDLED_FONT_IDS } from './bundledFonts';
import {
  cssFontParts,
  DEFAULT_FONT_FAMILY,
  FONT_CATALOGUE,
  FONT_FAMILIES,
  fontFamilyOrFallback,
  isCataloguedFont,
} from './catalogue';
import { FONT_LOADERS } from './loaders';

describe('FONT_CATALOGUE', () => {
  it('has about seventy fonts with unique ids and families, all named in FONT_FAMILIES', () => {
    expect(FONT_CATALOGUE.length).toBeGreaterThanOrEqual(65);
    const count = FONT_CATALOGUE.length;
    expect(new Set(FONT_CATALOGUE.map((font) => font.id)).size).toBe(count);
    expect(new Set(FONT_CATALOGUE.map((font) => font.family)).size).toBe(count);
    expect(new Set(FONT_CATALOGUE.map((font) => font.family))).toEqual(
      new Set(Object.values(FONT_FAMILIES)),
    );
  });

  it('keeps the families that templates and saved designs refer to', () => {
    expect(FONT_FAMILIES.inter).toBe('Inter Variable');
    for (const family of [
      'Space Grotesk',
      'IBM Plex Mono',
      'Playfair Display',
      'Roboto Slab',
      'Caveat',
      'Pacifico',
      'Permanent Marker',
      'Bebas Neue',
      'VT323',
    ]) {
      expect(isCataloguedFont(family)).toBe(true);
    }
  });

  it('covers every category and includes regular weight and a sample for each font', () => {
    expect(new Set(FONT_CATALOGUE.map((font) => font.category))).toEqual(
      new Set(['sans', 'serif', 'mono', 'handwriting', 'display', 'pixel']),
    );
    for (const font of FONT_CATALOGUE) {
      expect(font.weights).toContain(400);
      expect(font.sample.length).toBeGreaterThan(0);
    }
  });

  it('has a loader for every weight and real italic of every font, and for the emoji font', () => {
    for (const font of FONT_CATALOGUE) {
      for (const weight of font.weights) {
        expect(FONT_LOADERS, `${font.id} ${String(weight)}`).toHaveProperty(
          `${font.id}:${String(weight)}:normal`,
        );
      }
      if (font.italic) expect(FONT_LOADERS).toHaveProperty(`${font.id}:400:italic`);
    }
    expect(FONT_LOADERS).toHaveProperty('noto-emoji:400:normal');
  });

  it('ranks the best fonts for thermal paper 1..n without gaps or repeats', () => {
    const ranks = FONT_CATALOGUE.flatMap((font) =>
      font.printRank === null ? [] : [font.printRank],
    );
    expect(ranks.length).toBeGreaterThanOrEqual(12);
    expect(ranks.length).toBeLessThanOrEqual(16);
    expect([...ranks].sort((a, b) => a - b)).toEqual(ranks.map((_, index) => index + 1));
  });

  it('precaches exactly the bundled fonts, which all exist, plus the emoji font', () => {
    const bundled = FONT_CATALOGUE.filter((font) => font.bundled).map((font) => font.id);
    expect(new Set([...bundled, 'noto-emoji'])).toEqual(new Set(BUNDLED_FONT_IDS));
    expect(FONT_CATALOGUE.filter((font) => font.printRank !== null).every((f) => f.bundled)).toBe(
      true,
    );
  });

  it('uses Inter as the default', () => {
    expect(DEFAULT_FONT_FAMILY).toBe('Inter Variable');
  });
});

describe('fontFamilyOrFallback', () => {
  it('keeps a bundled family and replaces anything else with the default', () => {
    expect(fontFamilyOrFallback('Caveat')).toBe('Caveat');
    expect(fontFamilyOrFallback('Lobster')).toBe('Lobster');
    expect(fontFamilyOrFallback('Comic Sans MS')).toBe(DEFAULT_FONT_FAMILY);
    expect(fontFamilyOrFallback('')).toBe(DEFAULT_FONT_FAMILY);
  });
});

describe('cssFontParts', () => {
  it('maps document font styles to weight and slant', () => {
    expect(cssFontParts('normal')).toEqual({ weight: 400, slant: 'normal' });
    expect(cssFontParts('bold')).toEqual({ weight: 700, slant: 'normal' });
    expect(cssFontParts('italic')).toEqual({ weight: 400, slant: 'italic' });
    expect(cssFontParts('bold italic')).toEqual({ weight: 700, slant: 'italic' });
  });
});
