import { describe, expect, it } from 'vitest';
import { FONT_CATALOGUE } from './catalogue';
import { pickerSampleText } from './sampleText';
import { CATEGORY_ORDER, searchFonts, sortedForPicker } from './pickerOrder';

describe('sortedForPicker', () => {
  const sections = sortedForPicker(FONT_CATALOGUE);

  it('starts with the best fonts for thermal paper in rank order', () => {
    const first = sections[0];
    expect(first?.id).toBe('best');
    expect(first?.title).toBe('Best on thermal paper');
    expect(first?.fonts.map((font) => font.printRank)).toEqual(
      first?.fonts.map((_, index) => index + 1),
    );
    expect(first?.fonts[0]?.label).toBe('Inter');
  });

  it('follows with the categories in a fixed order, each sorted by name', () => {
    expect(sections.slice(1).map((section) => section.id)).toEqual(CATEGORY_ORDER);
    for (const section of sections.slice(1)) {
      const labels = section.fonts.map((font) => font.label);
      expect(labels).toEqual([...labels].sort((a, b) => a.localeCompare(b, 'en')));
    }
  });

  it('leaves out empty sections', () => {
    const onlyMono = FONT_CATALOGUE.filter(
      (font) => font.category === 'mono' && font.printRank === null,
    );
    expect(sortedForPicker(onlyMono).map((section) => section.id)).toEqual(['mono']);
  });
});

describe('searchFonts', () => {
  it('matches names case-insensitively', () => {
    expect(searchFonts(FONT_CATALOGUE, ' LOBS ').map((font) => font.label)).toEqual(['Lobster']);
  });

  it('matches the category name', () => {
    const found = searchFonts(FONT_CATALOGUE, 'pixel');
    expect(found.length).toBeGreaterThan(0);
    expect(found.every((font) => font.category === 'pixel')).toBe(true);
  });

  it('returns everything for an empty query and nothing for no match', () => {
    expect(searchFonts(FONT_CATALOGUE, '  ')).toHaveLength(FONT_CATALOGUE.length);
    expect(searchFonts(FONT_CATALOGUE, 'zzzz')).toEqual([]);
  });
});

describe('pickerSampleText', () => {
  it('is Swedish for Swedish browsers and English otherwise', () => {
    expect(pickerSampleText('sv-SE')).toBe('Hemmagjord sylt');
    expect(pickerSampleText('sv')).toBe('Hemmagjord sylt');
    expect(pickerSampleText('en-US')).toBe('Homemade jam');
    expect(pickerSampleText('')).toBe('Homemade jam');
  });
});
