import { FONT_FAMILIES } from '../fonts/catalogue';
import { formatForProfile } from '../media/geometry';
import { content, line, text } from './builders';
import { pick, type TemplateFactory } from './locale';
import { profileById } from './profiles';

// 456 × 200 dots, printed x = 36 … 420.
export const belongsTo: TemplateFactory = (locale) => ({
  id: 'belongs-to',
  name: 'Belongs to',
  description: 'Name and phone number for things that may get lost.',
  category: 'names',
  content: content('Belongs to', formatForProfile(profileById('sticker-57x25')), [
    text({
      id: 'caption',
      name: 'Caption',
      x: 44,
      y: 16,
      width: 368,
      text: pick(locale, 'TILLHÖR', 'BELONGS TO'),
      fontFamily: FONT_FAMILIES.montserrat,
      fontStyle: 'bold',
      fontSize: 22,
      lineHeight: 1,
      letterSpacing: 3,
    }),
    text({
      id: 'name',
      name: 'Name',
      x: 44,
      y: 48,
      width: 368,
      text: pick(locale, 'Alva Berg', 'Alex Smith'),
      fontFamily: FONT_FAMILIES.rubik,
      fontStyle: 'bold',
      fontSize: 56,
      lineHeight: 1,
    }),
    line({
      id: 'divider',
      name: 'Divider',
      x: 44,
      y: 122,
      dx: 368,
      dy: 0,
      strokeWidth: 3,
      dashed: true,
    }),
    text({
      id: 'phone',
      name: 'Phone',
      x: 44,
      y: 138,
      width: 368,
      text: pick(locale, '070-000 00 00', '+1 555 000 0000'),
      fontFamily: FONT_FAMILIES.montserrat,
      fontSize: 36,
      lineHeight: 1,
    }),
  ]),
});
