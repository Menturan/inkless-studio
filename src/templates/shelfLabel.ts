import { FONT_FAMILIES } from '../fonts/catalogue';
import { formatForProfile } from '../media/geometry';
import { content, line, text } from './builders';
import { pick, type TemplateFactory } from './locale';
import { profileById } from './profiles';

// 456 × 200 dots, printed x = 36 … 420.
export const shelfLabel: TemplateFactory = (locale) => ({
  id: 'shelf-label',
  name: 'Shelf label',
  description: 'One big word with a small line below it.',
  category: 'storage',
  content: content('Shelf label', formatForProfile(profileById('sticker-57x25')), [
    text({
      id: 'word',
      name: 'Word',
      x: 44,
      y: 22,
      width: 368,
      text: pick(locale, 'KRYDDOR', 'SPICES'),
      fontFamily: FONT_FAMILIES.archivoBlack,
      fontSize: 72,
      lineHeight: 1,
    }),
    line({ id: 'divider', name: 'Divider', x: 44, y: 112, dx: 368, dy: 0, strokeWidth: 4 }),
    text({
      id: 'subtitle',
      name: 'Subtitle',
      x: 44,
      y: 130,
      width: 368,
      text: pick(locale, 'Burkar och påsar', 'Jars and bags'),
      fontFamily: FONT_FAMILIES.montserrat,
      fontStyle: 'bold',
      fontSize: 30,
      lineHeight: 1,
    }),
  ]),
});
