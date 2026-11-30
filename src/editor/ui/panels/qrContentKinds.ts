import type { QrContent } from '../../../document/schema';

export type QrKind = QrContent['kind'];

/** The content tabs, in the order of the design. */
export const QR_KINDS: { kind: QrKind; label: string }[] = [
  { kind: 'url', label: 'Link' },
  { kind: 'wifi', label: 'Wi-Fi' },
  { kind: 'vcard', label: 'Contact' },
  { kind: 'text', label: 'Text' },
  { kind: 'email', label: 'Email' },
  { kind: 'sms', label: 'SMS' },
];

/** Empty content of a kind, for when the user switches tabs. */
export function emptyContent(kind: QrKind): QrContent {
  switch (kind) {
    case 'url':
      return { kind, url: '' };
    case 'text':
      return { kind, text: '' };
    case 'wifi':
      return { kind, ssid: '', password: '', security: 'WPA', hidden: false };
    case 'vcard':
      return { kind, name: '', phone: '', email: '', organization: '', url: '' };
    case 'email':
      return { kind, to: '', subject: '', body: '' };
    case 'sms':
      return { kind, phone: '', message: '' };
  }
}
