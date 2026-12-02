import { render } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { CrosswordThumbnail } from './CrosswordThumbnail';
import { WordScrambleThumbnail } from './WordScrambleThumbnail';
import { WordSearchThumbnail } from './WordSearchThumbnail';

describe.each([
  ['crossword', CrosswordThumbnail],
  ['word search', WordSearchThumbnail],
  ['word scramble', WordScrambleThumbnail],
])('%s thumbnail', (_name, Thumbnail) => {
  it('is a hidden 60 × 60 ink drawing', () => {
    const { container } = render(<Thumbnail />);
    const svg = container.querySelector('svg');
    expect(svg).toHaveAttribute('aria-hidden', 'true');
    expect(svg).toHaveAttribute('width', '60');
    expect(svg).toHaveAttribute('height', '60');
    expect(container.innerHTML).not.toMatch(/#(?!141414)[0-9a-f]{3,6}/i);
  });
});
