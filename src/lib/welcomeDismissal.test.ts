import { afterEach, describe, expect, it, vi } from 'vitest';
import { dismissWelcome, isWelcomeDismissed } from './welcomeDismissal';

afterEach(() => {
  localStorage.clear();
  vi.restoreAllMocks();
});

describe('welcomeDismissal', () => {
  it('is not dismissed at first and remembers a dismissal', () => {
    expect(isWelcomeDismissed()).toBe(false);
    dismissWelcome();
    expect(isWelcomeDismissed()).toBe(true);
  });

  it('survives storage that throws', () => {
    vi.spyOn(Storage.prototype, 'getItem').mockImplementation(() => {
      throw new Error('blocked');
    });
    vi.spyOn(Storage.prototype, 'setItem').mockImplementation(() => {
      throw new Error('blocked');
    });
    expect(isWelcomeDismissed()).toBe(false);
    expect(() => {
      dismissWelcome();
    }).not.toThrow();
  });
});
