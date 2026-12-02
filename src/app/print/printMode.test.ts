import { describe, expect, it } from 'vitest';
import { fakeClassicConnection, fakeConnection } from '../testUtils';
import { effectiveMode } from './printMode';

describe('effectiveMode', () => {
  it('keeps the chosen mode when the printer offers it', () => {
    expect(effectiveMode('4bpp', fakeConnection())).toBe('4bpp');
  });

  it('falls back to black and white on a printer without grey', () => {
    expect(effectiveMode('4bpp', fakeClassicConnection())).toBe('1bpp');
    expect(effectiveMode('1bpp', fakeClassicConnection())).toBe('1bpp');
  });

  it('keeps the chosen mode while no printer is connected', () => {
    expect(effectiveMode('4bpp', null)).toBe('4bpp');
  });
});
