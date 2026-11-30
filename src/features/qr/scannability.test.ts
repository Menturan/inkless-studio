import { describe, expect, it } from 'vitest';
import {
  dotsPerModule,
  estimateModuleCount,
  marginDots,
  qrVersionFor,
  scanVerdict,
} from './scannability';

describe('estimateModuleCount', () => {
  it('finds version 2 (25 modules) for a short url at M', () => {
    expect(qrVersionFor('https://example.com', 'M')).toBe(2);
    expect(estimateModuleCount('https://example.com', 'M')).toBe(25);
  });

  it('uses version 1 for empty and tiny payloads', () => {
    expect(estimateModuleCount('', 'H')).toBe(21);
    expect(qrVersionFor('1234567', 'H')).toBe(1);
  });

  it('switches version exactly at the capacity limit', () => {
    expect(qrVersionFor('a'.repeat(14), 'M')).toBe(1);
    expect(qrVersionFor('a'.repeat(15), 'M')).toBe(2);
    expect(qrVersionFor('a'.repeat(17), 'L')).toBe(1);
    expect(qrVersionFor('a'.repeat(18), 'L')).toBe(2);
    expect(qrVersionFor('a'.repeat(2953), 'L')).toBe(40);
    expect(estimateModuleCount('a'.repeat(2953), 'L')).toBe(177);
  });

  it('needs a larger symbol for higher error correction', () => {
    const payload = 'a'.repeat(63);
    expect(qrVersionFor(payload, 'L')).toBe(4);
    expect(qrVersionFor(payload, 'M')).toBe(5);
    expect(qrVersionFor(payload, 'Q')).toBe(6);
    expect(qrVersionFor(payload, 'H')).toBe(7);
  });

  it('counts UTF-8 bytes, not characters', () => {
    expect(qrVersionFor('å'.repeat(8), 'M')).toBe(2);
    expect(qrVersionFor('a'.repeat(8), 'M')).toBe(1);
  });

  it('rejects a payload that does not fit version 40', () => {
    expect(() => estimateModuleCount('a'.repeat(2954), 'L')).toThrow(RangeError);
  });
});

describe('dotsPerModule and marginDots', () => {
  it('includes the quiet zone in the module count', () => {
    expect(dotsPerModule(290, 25, 2)).toBe(10);
    expect(dotsPerModule(100, 21, 0)).toBeCloseTo(4.76, 2);
  });

  it('gives a margin that is exactly margin modules wide', () => {
    expect(marginDots(290, 25, 2)).toBe(20);
    expect(marginDots(290, 25, 0)).toBe(0);
  });
});

describe('scanVerdict', () => {
  it('rates by dots per module', () => {
    expect(scanVerdict(4)).toBe('good');
    expect(scanVerdict(3)).toBe('good');
    expect(scanVerdict(2.99)).toBe('risky');
    expect(scanVerdict(2)).toBe('risky');
    expect(scanVerdict(1.99)).toBe('too-small');
  });
});
