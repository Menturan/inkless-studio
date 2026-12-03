import { describe, expect, it } from 'vitest';
import { TEST_NOW } from '../../test/setup';
import { formatPrintedAt } from './printedTime';

/** Local-time ISO strings, so the tests do not depend on the machine's time zone. */
function iso(year: number, month: number, day: number, hour = 12, minute = 0): string {
  return new Date(year, month - 1, day, hour, minute).toISOString();
}

describe('formatPrintedAt', () => {
  // TEST_NOW is 11 March 2026, 10:00.
  it('says today with a 24-hour time', () => {
    expect(formatPrintedAt(iso(2026, 3, 11, 18, 40), TEST_NOW)).toBe('today 18:40');
    expect(formatPrintedAt(iso(2026, 3, 11, 0, 5), TEST_NOW)).toBe('today 00:05');
  });

  it('says yesterday with the time', () => {
    expect(formatPrintedAt(iso(2026, 3, 10, 9, 12), TEST_NOW)).toBe('yesterday 09:12');
  });

  it('gives the day and month earlier in the year', () => {
    expect(formatPrintedAt(iso(2026, 3, 9, 23, 59), TEST_NOW)).toBe('9 Mar');
    expect(formatPrintedAt(iso(2026, 1, 1), TEST_NOW)).toBe('1 Jan');
  });

  it('adds the year outside the current year', () => {
    expect(formatPrintedAt(iso(2025, 12, 1), TEST_NOW)).toBe('1 Dec 2025');
  });

  it('counts yesterday across a month boundary', () => {
    const now = new Date(2026, 3, 1, 8, 0);
    expect(formatPrintedAt(iso(2026, 3, 31, 21, 30), now)).toBe('yesterday 21:30');
  });

  it('is empty for an unreadable date', () => {
    expect(formatPrintedAt('not a date', TEST_NOW)).toBe('');
  });
});
