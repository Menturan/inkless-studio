import { describe, expect, it } from 'vitest';
import { printerReportUrl } from './printerReport';

describe('printerReportUrl', () => {
  it('opens a new issue with the printer name filled in', () => {
    const url = new URL(printerReportUrl('GB02'));
    expect(url.origin + url.pathname).toBe('https://github.com/Menturan/inkless-studio/issues/new');
    expect(url.searchParams.get('title')).toBe('Printer report: GB02');
    expect(url.searchParams.get('body')).toContain('Printer name: GB02');
  });

  it('copes with a printer without a name', () => {
    expect(new URL(printerReportUrl(undefined)).searchParams.get('title')).toBe(
      'Printer report: unknown',
    );
  });
});
