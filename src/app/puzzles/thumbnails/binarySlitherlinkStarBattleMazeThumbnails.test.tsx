import { render } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { BinaryThumbnail } from './BinaryThumbnail';
import { MazeThumbnail } from './MazeThumbnail';
import { SlitherlinkThumbnail } from './SlitherlinkThumbnail';
import { StarBattleThumbnail } from './StarBattleThumbnail';

describe.each([
  ['binary', BinaryThumbnail],
  ['slitherlink', SlitherlinkThumbnail],
  ['star battle', StarBattleThumbnail],
  ['maze', MazeThumbnail],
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
