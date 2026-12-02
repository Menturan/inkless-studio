import { describe, expect, it } from 'vitest';
import { createRandom, pickOne, randomInt, shuffle } from './random';

describe('seeded random', () => {
  it('repeats the same sequence for the same seed', () => {
    const a = createRandom(42);
    const b = createRandom(42);
    expect(Array.from({ length: 10 }, () => a())).toEqual(Array.from({ length: 10 }, () => b()));
  });

  it('differs for another seed and stays in [0, 1)', () => {
    const a = createRandom(1);
    const b = createRandom(2);
    const first = Array.from({ length: 5 }, () => a());
    expect(first).not.toEqual(Array.from({ length: 5 }, () => b()));
    expect(first.every((v) => v >= 0 && v < 1)).toBe(true);
  });

  it('randomInt covers the inclusive range', () => {
    const random = createRandom(7);
    const seen = new Set(Array.from({ length: 200 }, () => randomInt(random, 3, 6)));
    expect([...seen].sort()).toEqual([3, 4, 5, 6]);
  });

  it('shuffle returns a new permutation and leaves the input alone', () => {
    const input = [1, 2, 3, 4, 5, 6, 7, 8];
    const out = shuffle(createRandom(3), input);
    expect(input).toEqual([1, 2, 3, 4, 5, 6, 7, 8]);
    expect([...out].sort()).toEqual(input);
    expect(out).toEqual(shuffle(createRandom(3), input));
  });

  it('pickOne picks from the list', () => {
    expect(['a', 'b']).toContain(pickOne(createRandom(5), ['a', 'b']));
  });
});
