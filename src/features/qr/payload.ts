import type { QrContent } from '../../document/schema';

/** Wi-Fi QR convention: backslash-escape \ ; , : and ". */
function escapeWifi(value: string): string {
  return value.replace(/[\\;,:"]/g, (character) => `\\${character}`);
}

/** vCard 3.0 text values: escape \ ; , and line breaks. */
function escapeVCard(value: string): string {
  return value.replace(/[\\;,]/g, (character) => `\\${character}`).replace(/\r\n|\r|\n/g, '\\n');
}

function vCardName(name: string): string {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  const family = parts.length > 1 ? (parts.at(-1) ?? '') : '';
  const given = parts.length > 1 ? parts.slice(0, -1).join(' ') : (parts[0] ?? '');
  return `N:${escapeVCard(family)};${escapeVCard(given)};;;`;
}

function wifiPayload(content: Extract<QrContent, { kind: 'wifi' }>): string {
  const fields = [`T:${content.security}`, `S:${escapeWifi(content.ssid)}`];
  if (content.security !== 'nopass' && content.password !== '') {
    fields.push(`P:${escapeWifi(content.password)}`);
  }
  fields.push(`H:${content.hidden ? 'true' : 'false'}`);
  return `WIFI:${fields.join(';')};;`;
}

function vCardPayload(content: Extract<QrContent, { kind: 'vcard' }>): string {
  const name = content.name.trim();
  const lines = ['BEGIN:VCARD', 'VERSION:3.0', `FN:${escapeVCard(name)}`, vCardName(name)];
  const optional: [string, string, boolean][] = [
    ['TEL', content.phone.trim(), true],
    ['EMAIL', content.email.trim(), true],
    ['ORG', content.organization.trim(), true],
    // A URL is a URI value, not text: it is not escaped, only kept on one line.
    ['URL', content.url.trim().replace(/[\r\n]+/g, ''), false],
  ];
  for (const [property, value, isText] of optional) {
    if (value !== '') lines.push(`${property}:${isText ? escapeVCard(value) : value}`);
  }
  lines.push('END:VCARD');
  return lines.join('\r\n');
}

function emailPayload(content: Extract<QrContent, { kind: 'email' }>): string {
  const query: string[] = [];
  if (content.subject !== '') query.push(`subject=${encodeURIComponent(content.subject)}`);
  if (content.body !== '') query.push(`body=${encodeURIComponent(content.body)}`);
  return `mailto:${content.to.trim()}${query.length > 0 ? `?${query.join('&')}` : ''}`;
}

/** The string a QR code encodes for this content. */
export function buildQrPayload(content: QrContent): string {
  switch (content.kind) {
    case 'url':
      return content.url.trim();
    case 'text':
      return content.text;
    case 'wifi':
      return wifiPayload(content);
    case 'vcard':
      return vCardPayload(content);
    case 'email':
      return emailPayload(content);
    case 'sms':
      return `SMSTO:${content.phone.trim()}:${content.message}`;
  }
}
