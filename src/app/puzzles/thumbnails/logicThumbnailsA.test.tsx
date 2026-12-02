import { render } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { FutoshikiThumbnail } from './FutoshikiThumbnail';
import { KenkenThumbnail } from './KenkenThumbnail';
import { NonogramThumbnail } from './NonogramThumbnail';
import { SkyscrapersThumbnail } from './SkyscrapersThumbnail';

describe.each([
  ['nonogram', NonogramThumbnail],
  ['kenken', KenkenThumbnail],
  ['skyscrapers', SkyscrapersThumbnail],
  ['futoshiki', FutoshikiThumbnail],
])('%s thumbnail', (_name, Thumbnail) => {
  it('is a hidden 60 × 60 svg in the ink colour', () => {
    const { container } = render(<Thumbnail />);
    const svg = container.querySelector('svg');
    expect(svg?.getAttribute('aria-hidden')).toBe('true');
    expect(svg?.getAttribute('width')).toBe('60');
    expect(svg?.getAttribute('height')).toBe('60');
    expect(svg?.getAttribute('stroke')).toBe('#141414');
  });
});
