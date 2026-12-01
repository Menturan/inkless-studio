import { FONT_FAMILIES } from '../fonts/catalogue';
import { formatForProfile } from '../media/geometry';
import { content, qr, text } from './builders';
import { pick, type TemplateFactory } from './locale';
import { profileById } from './profiles';

// 456 × 240 dots, printed x = 36 … 420: the QR code on the left, the same details as text on the right.
export const contactCard: TemplateFactory = (locale) => {
  const name = pick(locale, 'Alva Berg', 'Alex Smith');
  const phone = pick(locale, '070-174 06 05', '555-0100');
  const email = pick(locale, 'alva@example.com', 'alex@example.com');
  return {
    id: 'contact-card',
    name: 'Contact card',
    description: 'A QR code that saves a contact, with the details beside it.',
    category: 'shop',
    content: content('Contact card', formatForProfile(profileById('sticker-57x30')), [
      qr({
        id: 'contact-qr',
        name: 'Contact QR code',
        x: 44,
        y: 36,
        size: 168,
        content: { kind: 'vcard', name, phone, email, organization: '', url: '' },
      }),
      text({
        id: 'name',
        name: 'Name',
        x: 228,
        y: 54,
        width: 184,
        text: name,
        fontFamily: FONT_FAMILIES.rubik,
        fontStyle: 'bold',
        fontSize: 30,
        lineHeight: 1,
      }),
      text({
        id: 'phone',
        name: 'Phone',
        x: 228,
        y: 106,
        width: 184,
        text: phone,
        fontFamily: FONT_FAMILIES.montserrat,
        fontSize: 22,
        lineHeight: 1,
      }),
      text({
        id: 'email',
        name: 'Email',
        x: 228,
        y: 142,
        width: 184,
        text: email,
        fontFamily: FONT_FAMILIES.montserrat,
        fontSize: 19,
        lineHeight: 1,
      }),
    ]),
  };
};
