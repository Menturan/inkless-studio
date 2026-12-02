import { render } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { BattleshipThumbnail } from './BattleshipThumbnail';
import { BingoThumbnail } from './BingoThumbnail';
import { DotToDotThumbnail } from './DotToDotThumbnail';
import { DotsAndBoxesThumbnail } from './DotsAndBoxesThumbnail';
import { MathSheetThumbnail } from './MathSheetThumbnail';
import { SecretCodeThumbnail } from './SecretCodeThumbnail';
import { TicTacToeThumbnail } from './TicTacToeThumbnail';

describe.each([
  ['dot to dot', DotToDotThumbnail],
  ['secret code', SecretCodeThumbnail],
  ['math sheet', MathSheetThumbnail],
  ['bingo', BingoThumbnail],
  ['tic-tac-toe', TicTacToeThumbnail],
  ['dots and boxes', DotsAndBoxesThumbnail],
  ['battleship', BattleshipThumbnail],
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
