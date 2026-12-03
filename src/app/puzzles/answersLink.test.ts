import { describe, expect, it } from 'vitest';
import { buildAnswersLink, MAX_ANSWERS_QR_VERSION, parseAnswersPayload } from './answersLink';
import { qrVersionFor } from '../../features/qr/scannability';

function payloadOf(link: string): string {
  return link.slice(link.indexOf('?p=') + 3);
}

function encode(value: unknown): string {
  const bytes = new TextEncoder().encode(JSON.stringify(value));
  return btoa(String.fromCharCode(...bytes))
    .replaceAll('+', '-')
    .replaceAll('/', '_')
    .replaceAll('=', '');
}

const GOOD = { v: 1, c: 'K7Q2', l: 'sv', h: 'Pyssel', s: { level: 'hard' } };

describe('buildAnswersLink', () => {
  it('builds origin + base + hash route with the payload and no padding', () => {
    const link = buildAnswersLink('sudoku', {
      code: 'K7Q2',
      locale: 'en',
      heading: 'Sunday',
      settings: { level: 'hard' },
    });
    expect(link).toMatch(
      new RegExp(
        `^${location.origin}${import.meta.env.BASE_URL}#/puzzles/sudoku/answers\\?p=[\\w-]+$`,
      ),
    );
    expect(payloadOf(link ?? '')).not.toContain('=');
  });

  it('round-trips code, locale, heading and settings including Å Ä Ö', () => {
    const settings = { message: 'ÅÄÖ åäö är kul', symbols: 'shapes' };
    const link = buildAnswersLink('secret-code', {
      code: 'K7Q2',
      locale: 'sv',
      heading: 'Hemligt ÅÄÖ',
      settings,
    });
    if (link === null) throw new Error('no link');
    const parsed = parseAnswersPayload('secret-code', payloadOf(link));
    expect(parsed?.payload.code).toBe('K7Q2');
    expect(parsed?.payload.locale).toBe('sv');
    expect(parsed?.payload.heading).toBe('Hemligt ÅÄÖ');
    expect(parsed?.payload.settings).toEqual(parsed?.entry.puzzle.parseSettings(settings));
    expect(JSON.stringify(parsed?.payload.settings)).toContain('ÅÄÖ åäö är kul');
  });

  it('leaves the heading out when empty and reads it back as empty', () => {
    const link = buildAnswersLink('sudoku', {
      code: 'K7Q2',
      locale: 'en',
      heading: '  ',
      settings: { level: 'easy' },
    });
    if (link === null) throw new Error('no link');
    expect(atob(payloadOf(link).replaceAll('-', '+').replaceAll('_', '/'))).not.toContain('"h"');
    expect(parseAnswersPayload('sudoku', payloadOf(link))?.payload.heading).toBe('');
  });

  it('re-parses the settings with the kind definition', () => {
    const parsed = parseAnswersPayload('sudoku', encode({ ...GOOD, s: { level: 'nonsense' } }));
    expect(parsed?.payload.settings).toEqual(parsed?.entry.puzzle.defaultSettings());
  });

  it('returns null when the QR code would need a version above 13', () => {
    const long = buildAnswersLink('sudoku', {
      code: 'K7Q2',
      locale: 'en',
      heading: 'x'.repeat(500),
      settings: { level: 'easy' },
    });
    expect(long).toBeNull();
    const fits = buildAnswersLink('sudoku', {
      code: 'K7Q2',
      locale: 'en',
      heading: 'x'.repeat(100),
      settings: { level: 'easy' },
    });
    expect(fits).not.toBeNull();
    expect(qrVersionFor(fits ?? '', 'M')).toBeLessThanOrEqual(MAX_ANSWERS_QR_VERSION);
  });
});

describe('parseAnswersPayload', () => {
  it('accepts a good payload', () => {
    const parsed = parseAnswersPayload('sudoku', encode(GOOD));
    expect(parsed?.payload.code).toBe('K7Q2');
    expect(parsed?.payload.locale).toBe('sv');
    expect(parsed?.payload.heading).toBe('Pyssel');
  });

  it.each([
    ['bad base64 characters', 'not base64!!'],
    ['impossible base64 length', 'abcde'],
    ['empty', ''],
    ['not JSON', btoa('{nope').replaceAll('=', '')],
    ['invalid UTF-8', btoa(String.fromCharCode(0xff, 0xfe)).replaceAll('=', '')],
    ['wrong v', encode({ ...GOOD, v: 2 })],
    ['missing v', encode({ c: 'K7Q2', l: 'sv', s: {} })],
    ['bad code', encode({ ...GOOD, c: 'K7O1' })],
    ['short code', encode({ ...GOOD, c: 'K7Q' })],
    ['bad locale', encode({ ...GOOD, l: 'fr' })],
    ['heading not a string', encode({ ...GOOD, h: 5 })],
    ['not an object', encode([1, 2])],
  ])('rejects %s', (_name, encoded) => {
    expect(parseAnswersPayload('sudoku', encoded)).toBeNull();
  });

  it('rejects an unknown kind', () => {
    expect(parseAnswersPayload('not-a-puzzle', encode(GOOD))).toBeNull();
  });
});
