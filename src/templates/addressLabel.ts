import { FONT_FAMILIES } from '../fonts/catalogue';
import { formatForProfile } from '../media/geometry';
import { content, line, text } from './builders';
import { profileById } from './profiles';
import { pick, type TemplateFactory } from './locale';

// 456 dots wide, printed x = 36 … 420.
export const addressLabel: TemplateFactory = (locale) => ({
  id: 'address-label',
  name: 'Address label',
  description: 'Sender line on top, recipient name and address below.',
  category: 'names',
  content: content('Address label', formatForProfile(profileById('sticker-57x30')), [
    text({
      id: 'from-caption',
      name: 'From caption',
      x: 48,
      y: 12,
      width: 360,
      text: pick(locale, 'FRÅN', 'FROM'),
      fontSize: 22,
      fontStyle: 'bold',
      lineHeight: 1,
      letterSpacing: 2,
    }),
    text({
      id: 'sender',
      name: 'Sender',
      x: 48,
      y: 38,
      width: 360,
      text: pick(locale, 'Anna Berg, Torget 1, Ort', 'Jane Doe, 1 Main St, Town'),
      fontSize: 24,
      lineHeight: 1,
    }),
    line({
      id: 'divider',
      name: 'Divider',
      x: 48,
      y: 76,
      dx: 360,
      dy: 0,
      strokeWidth: 2,
      dashed: true,
    }),
    text({
      id: 'to-caption',
      name: 'To caption',
      x: 48,
      y: 86,
      width: 360,
      text: pick(locale, 'TILL', 'TO'),
      fontSize: 22,
      fontStyle: 'bold',
      lineHeight: 1,
      letterSpacing: 2,
    }),
    text({
      id: 'recipient',
      name: 'Recipient',
      x: 48,
      y: 108,
      width: 360,
      text: pick(locale, 'Erik Holm', 'John Smith'),
      fontFamily: FONT_FAMILIES.playfairDisplay,
      fontStyle: 'bold',
      fontSize: 38,
      lineHeight: 1,
    }),
    text({
      id: 'address',
      name: 'Address',
      x: 48,
      y: 154,
      width: 360,
      text: pick(locale, 'Långvägen 22\n543 21 Staden', '22 Long Road\n54321 City'),
      fontSize: 28,
      lineHeight: 1.15,
    }),
  ]),
});
