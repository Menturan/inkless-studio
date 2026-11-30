import { describe, expect, it } from 'vitest';
import type { QrContent } from '../../document/schema';
import { buildQrPayload } from './payload';

type Wifi = Extract<QrContent, { kind: 'wifi' }>;
type VCard = Extract<QrContent, { kind: 'vcard' }>;

const wifi = (change: Partial<Wifi>): QrContent => ({
  kind: 'wifi',
  ssid: 'Home',
  password: 'secret',
  security: 'WPA',
  hidden: false,
  ...change,
});

const vcard = (change: Partial<VCard>): QrContent => ({
  kind: 'vcard',
  name: 'Ada Lovelace',
  phone: '',
  email: '',
  organization: '',
  url: '',
  ...change,
});

describe('buildQrPayload', () => {
  it('passes a trimmed url through unchanged', () => {
    expect(buildQrPayload({ kind: 'url', url: '  https://example.com/a?b=c  ' })).toBe(
      'https://example.com/a?b=c',
    );
  });

  it('keeps text as typed', () => {
    expect(buildQrPayload({ kind: 'text', text: ' Hello\nworld ' })).toBe(' Hello\nworld ');
  });

  describe('wifi', () => {
    it('builds the standard string', () => {
      expect(buildQrPayload(wifi({}))).toBe('WIFI:T:WPA;S:Home;P:secret;H:false;;');
      expect(buildQrPayload(wifi({ security: 'WEP', hidden: true }))).toBe(
        'WIFI:T:WEP;S:Home;P:secret;H:true;;',
      );
    });

    it('escapes backslash, semicolon, comma, colon and quote', () => {
      expect(buildQrPayload(wifi({ ssid: 'a;b,c:d"e\\f', password: 'p;q' }))).toBe(
        String.raw`WIFI:T:WPA;S:a\;b\,c\:d\"e\\f;P:p\;q;H:false;;`,
      );
    });

    it('omits the password for open networks and when empty', () => {
      expect(buildQrPayload(wifi({ security: 'nopass', password: 'ignored' }))).toBe(
        'WIFI:T:nopass;S:Home;H:false;;',
      );
      expect(buildQrPayload(wifi({ password: '' }))).toBe('WIFI:T:WPA;S:Home;H:false;;');
    });
  });

  describe('vcard', () => {
    it('builds a 3.0 card with CRLF line endings', () => {
      const payload = buildQrPayload(
        vcard({
          phone: '+46 70 174 06 05',
          email: 'ada@example.com',
          organization: 'Analytical Engines',
          url: 'https://example.com',
        }),
      );
      expect(payload).toBe(
        [
          'BEGIN:VCARD',
          'VERSION:3.0',
          'FN:Ada Lovelace',
          'N:Lovelace;Ada;;;',
          'TEL:+46 70 174 06 05',
          'EMAIL:ada@example.com',
          'ORG:Analytical Engines',
          'URL:https://example.com',
          'END:VCARD',
        ].join('\r\n'),
      );
      expect(payload.split('\r\n').every((line) => !line.includes('\n'))).toBe(true);
    });

    it('omits empty optional fields and handles a single name', () => {
      expect(buildQrPayload(vcard({ name: 'Cher' }))).toBe(
        'BEGIN:VCARD\r\nVERSION:3.0\r\nFN:Cher\r\nN:;Cher;;;\r\nEND:VCARD',
      );
    });

    it('splits a long name at its last word', () => {
      expect(buildQrPayload(vcard({ name: 'Mary Jane van Dyke' }))).toContain(
        'N:Dyke;Mary Jane van;;;',
      );
    });

    it('escapes comma, semicolon, backslash and newlines', () => {
      const payload = buildQrPayload(vcard({ organization: 'A, B; C\\D\nE' }));
      expect(payload).toContain(String.raw`ORG:A\, B\; C\\D\nE`);
    });
  });

  describe('email', () => {
    it('builds a bare mailto', () => {
      expect(buildQrPayload({ kind: 'email', to: ' a@b.se ', subject: '', body: '' })).toBe(
        'mailto:a@b.se',
      );
    });

    it('url-encodes subject and body', () => {
      expect(
        buildQrPayload({ kind: 'email', to: 'a@b.se', subject: 'Hi & bye', body: 'Line 1\nÅ?' }),
      ).toBe('mailto:a@b.se?subject=Hi%20%26%20bye&body=Line%201%0A%C3%85%3F');
      expect(buildQrPayload({ kind: 'email', to: 'a@b.se', subject: '', body: 'x' })).toBe(
        'mailto:a@b.se?body=x',
      );
    });
  });

  it('builds an SMSTO string', () => {
    expect(buildQrPayload({ kind: 'sms', phone: '+46701740605', message: 'Hello: you' })).toBe(
      'SMSTO:+46701740605:Hello: you',
    );
  });
});
