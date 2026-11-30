import { describe, expect, it } from 'vitest';
import {
  cssFontParts,
  DEFAULT_FONT_FAMILY,
  FONT_CATALOGUE,
  FONT_FAMILIES,
  fontFamilyOrFallback,
} from './catalogue';

describe('FONT_CATALOGUE', () => {
  it('has the ten bundled fonts with unique ids and families', () => {
    expect(FONT_CATALOGUE).toHaveLength(10);
    expect(new Set(FONT_CATALOGUE.map((font) => font.id)).size).toBe(10);
    expect(new Set(FONT_CATALOGUE.map((font) => font.family)).size).toBe(10);
    expect(new Set(FONT_CATALOGUE.map((font) => font.family))).toEqual(
      new Set(Object.values(FONT_FAMILIES)),
    );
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

  it('uses Inter as the default', () => {
    expect(DEFAULT_FONT_FAMILY).toBe('Inter Variable');
  });
});

describe('fontFamilyOrFallback', () => {
  it('keeps a bundled family and replaces anything else with the default', () => {
    expect(fontFamilyOrFallback('Caveat')).toBe('Caveat');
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
