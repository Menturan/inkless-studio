import { describe, expect, it } from 'vitest';
import { TEST_NOW } from '../../test/setup';
import { describeEdited } from './describeEdited';

function ago(ms: number): string {
  return new Date(TEST_NOW.getTime() - ms).toISOString();
}
const MIN = 60_000;
const HOUR = 60 * MIN;
const DAY = 24 * HOUR;

describe('describeEdited', () => {
  it.each([
    [10_000, 'edited just now'],
    [5 * MIN, 'edited 5 min ago'],
    [2 * HOUR + 10 * MIN, 'edited 2 h ago'],
    [30 * HOUR, 'edited yesterday'],
    [3 * DAY + HOUR, 'edited 3 days ago'],
    [60 * DAY, 'edited 10 Jan 2026'],
  ])('%i ms ago reads "%s"', (elapsed, expected) => {
    expect(describeEdited(ago(elapsed), TEST_NOW)).toBe(expected);
  });
});
