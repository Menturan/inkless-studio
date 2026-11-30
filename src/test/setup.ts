import 'fake-indexeddb/auto';
import '@testing-library/jest-dom/vitest';
import { cleanup } from '@testing-library/react';
import { afterEach, beforeEach, vi } from 'vitest';

// Mantine relies on these browser APIs, which jsdom does not implement.
Object.defineProperty(window, 'matchMedia', {
  writable: true,
  value: (query: string): MediaQueryList => {
    const mediaQueryList: Partial<MediaQueryList> = {
      matches: false,
      media: query,
      onchange: null,
      addEventListener: vi.fn(),
      removeEventListener: vi.fn(),
      dispatchEvent: vi.fn(),
    };
    return mediaQueryList as MediaQueryList;
  },
});

class ResizeObserverStub implements ResizeObserver {
  observe(): void {
    // no-op in jsdom
  }
  unobserve(): void {
    // no-op in jsdom
  }
  disconnect(): void {
    // no-op in jsdom
  }
}

vi.stubGlobal('ResizeObserver', ResizeObserverStub);

Element.prototype.scrollIntoView = vi.fn();

/**
 * The moment every test sees unless it sets its own (`vi.setSystemTime`): a Wednesday in the middle
 * of a week and a month, far from midnight and from any DST change. Dates computed from the real
 * clock would make results depend on the day the tests run. Only `Date` is faked, so timers stay
 * real unless a test fakes them.
 */
export const TEST_NOW = new Date('2026-03-11T10:00:00');

function pinClock(): void {
  vi.useFakeTimers({ toFake: ['Date'] });
  vi.setSystemTime(TEST_NOW);
}

pinClock();

beforeEach(() => {
  pinClock();
});

afterEach(() => {
  cleanup();
  vi.useRealTimers();
});
