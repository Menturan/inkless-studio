import { FONT_FAMILIES } from '../fonts/catalogue';
import { formatForProfile } from '../media/geometry';
import { content, line, symbol, text } from './builders';
import { pick, type TemplateFactory } from './locale';
import { profileById } from './profiles';

// 400 × 240 dots, printed x = 8 … 392: keep inside x = 14 … 386.
export const plantLabel: TemplateFactory = (locale) => ({
  id: 'plant-label',
  name: 'Plant label',
  description: 'A plant name with a leaf and care instructions.',
  category: 'shop',
  content: content('Plant label', formatForProfile(profileById('sticker-50x30')), [
    symbol({ id: 'leaf', name: 'Leaf', icon: 'leaf', x: 24, y: 18, size: 64, strokeWidth: 2.2 }),
    text({
      id: 'name',
      name: 'Plant name',
      x: 100,
      y: 28,
      width: 286,
      text: pick(locale, 'Rosmarin', 'Rosemary'),
      fontFamily: FONT_FAMILIES.fredoka,
      fontStyle: 'bold',
      fontSize: 54,
      lineHeight: 1,
    }),
    line({
      id: 'divider',
      name: 'Divider',
      x: 24,
      y: 106,
      dx: 352,
      dy: 0,
      strokeWidth: 3,
      dashed: true,
    }),
    text({
      id: 'water',
      name: 'Watering',
      x: 24,
      y: 124,
      width: 362,
      text: pick(locale, 'Vattna varje vecka', 'Water weekly'),
      fontFamily: FONT_FAMILIES.rubik,
      fontStyle: 'bold',
      fontSize: 30,
      lineHeight: 1,
    }),
    text({
      id: 'light',
      name: 'Light',
      x: 24,
      y: 172,
      width: 362,
      text: pick(locale, 'Gärna i fönstret', 'Likes a sunny window'),
      fontFamily: FONT_FAMILIES.patrickHand,
      fontSize: 28,
      lineHeight: 1,
    }),
  ]),
});
