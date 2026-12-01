import { describe, expect, it } from 'vitest';
import { elementSchema } from './schema';

const SYMBOL = {
  id: 's1',
  name: 'Box',
  x: 10,
  y: 20,
  rotation: 0,
  locked: false,
  hidden: false,
  type: 'symbol',
  source: 'tabler:box',
  paths: ['M12 3l8 4.5'],
  viewBox: 24,
  mode: 'stroke',
  strokeWidth: 2,
  ink: 'black',
  size: 128,
};

describe('symbol element schema', () => {
  it('accepts a symbol', () => {
    expect(elementSchema.safeParse(SYMBOL).success).toBe(true);
  });

  it.each([
    ['no paths', { paths: [] }],
    ['an empty path', { paths: [''] }],
    ['too many paths', { paths: Array.from({ length: 65 }, () => 'M0 0') }],
    ['an unknown mode', { mode: 'dashed' }],
    ['a zero view box', { viewBox: 0 }],
    ['a stroke that is too thin', { strokeWidth: 0.1 }],
    ['a stroke that is too thick', { strokeWidth: 11 }],
    ['no size', { size: 0 }],
    ['an unknown ink', { ink: 'red' }],
    ['no source', { source: '' }],
  ])('rejects %s', (_label, patch) => {
    expect(elementSchema.safeParse({ ...SYMBOL, ...patch }).success).toBe(false);
  });
});
