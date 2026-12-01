import { afterEach, describe, expect, it, vi } from 'vitest';
import { choosePrintSupport, printSupport } from './printSupport';

afterEach(() => {
  Reflect.deleteProperty(navigator, 'bluetooth');
  vi.restoreAllMocks();
});

describe('choosePrintSupport', () => {
  it('prefers Bluetooth, even on iOS', () => {
    expect(choosePrintSupport({ bluetooth: true, ios: false })).toBe('bluetooth');
    expect(choosePrintSupport({ bluetooth: true, ios: true })).toBe('bluetooth');
  });

  it('tells iOS from other browsers without Bluetooth', () => {
    expect(choosePrintSupport({ bluetooth: false, ios: true })).toBe('ios');
    expect(choosePrintSupport({ bluetooth: false, ios: false })).toBe('other-browser');
  });
});

describe('printSupport', () => {
  it('reads the real browser', () => {
    expect(printSupport()).toBe('other-browser');
    vi.spyOn(navigator, 'userAgent', 'get').mockReturnValue(
      'Mozilla/5.0 (iPhone; CPU iPhone OS 17_0)',
    );
    expect(printSupport()).toBe('ios');
    Object.defineProperty(navigator, 'bluetooth', { value: {}, configurable: true });
    expect(printSupport()).toBe('bluetooth');
  });
});
