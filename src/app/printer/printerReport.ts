import { SOURCE_URL } from '../settings/AboutSettings';

/**
 * A link to a new GitHub issue about an untested printer, with its name filled in. The person
 * checks and completes the text before sending; nothing is sent automatically.
 */
export function printerReportUrl(printerName: string | undefined): string {
  const name = printerName ?? 'unknown';
  const params = new URLSearchParams({
    title: `Printer report: ${name}`,
    body: `Printer name: ${name}\n\nWhat I printed:\n\nWhat came out (too light, cut off, garbled, nothing…):\n`,
  });
  return `${SOURCE_URL}/issues/new?${params.toString()}`;
}
