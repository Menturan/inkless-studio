const MINUTE_MS = 60_000;
const HOUR_MS = 60 * MINUTE_MS;
const DAY_MS = 24 * HOUR_MS;
const RELATIVE_DAYS_LIMIT = 30;

const DATE_FORMAT = new Intl.DateTimeFormat('en-GB', {
  day: 'numeric',
  month: 'short',
  year: 'numeric',
});

/** "edited 2 h ago", "edited yesterday", "edited 3 days ago", or the date for older designs. */
export function describeEdited(updatedAt: string, now: Date): string {
  const then = new Date(updatedAt);
  const elapsed = now.getTime() - then.getTime();
  if (elapsed < MINUTE_MS) return 'edited just now';
  if (elapsed < HOUR_MS) return `edited ${String(Math.floor(elapsed / MINUTE_MS))} min ago`;
  if (elapsed < DAY_MS) return `edited ${String(Math.floor(elapsed / HOUR_MS))} h ago`;
  if (elapsed < 2 * DAY_MS) return 'edited yesterday';
  const days = Math.floor(elapsed / DAY_MS);
  if (days <= RELATIVE_DAYS_LIMIT) return `edited ${String(days)} days ago`;
  return `edited ${DATE_FORMAT.format(then)}`;
}
