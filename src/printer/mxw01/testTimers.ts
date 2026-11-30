import { vi } from 'vitest';

/** One fixed moment for tests that fake all timers: mid-week, mid-month, far from midnight. */
const FAKE_NOW = new Date('2026-03-11T10:00:00');

/** Fake every timer (and `performance`) for one test; call from `beforeEach`. */
export function useFullFakeTimers(): void {
  vi.useFakeTimers({
    toFake: ['setTimeout', 'clearTimeout', 'setInterval', 'clearInterval', 'Date', 'performance'],
  });
  vi.setSystemTime(FAKE_NOW);
}

type Outcome<T> =
  { done: false } | { done: true; ok: true; value: T } | { done: true; ok: false; error: unknown };

/** Advance the fake clock until `promise` settles, then return or rethrow its outcome. */
export async function settle<T>(promise: Promise<T>, maxMs = 120_000): Promise<T> {
  const box: { outcome: Outcome<T> } = { outcome: { done: false } };
  promise.then(
    (value) => {
      box.outcome = { done: true, ok: true, value };
    },
    (error: unknown) => {
      box.outcome = { done: true, ok: false, error };
    },
  );
  for (let elapsed = 0; elapsed <= maxMs && !box.outcome.done; elapsed += 5) {
    await vi.advanceTimersByTimeAsync(5);
  }
  const { outcome } = box;
  if (!outcome.done)
    throw new Error(`Promise did not settle within ${String(maxMs)} ms of fake time`);
  if (!outcome.ok) throw outcome.error instanceof Error ? outcome.error : new Error('rejected');
  return outcome.value;
}
