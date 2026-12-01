import { FONT_FAMILIES } from '../fonts/catalogue';
import { formatForProfile } from '../media/geometry';
import { content, symbol, text } from './builders';
import { pick, type TemplateFactory } from './locale';
import { profileById } from './profiles';

// 456 × 240 dots, printed x = 36 … 420.
export const fromTheKitchen: TemplateFactory = (locale) => ({
  id: 'from-the-kitchen',
  name: 'From the kitchen of',
  description: 'A name in script with a heart, for gifts of food.',
  category: 'cozy',
  content: content('From the kitchen of', formatForProfile(profileById('sticker-57x30')), [
    text({
      id: 'caption',
      name: 'Caption',
      x: 44,
      y: 22,
      width: 368,
      text: pick(locale, 'FRÅN KÖKET HOS', 'FROM THE KITCHEN OF'),
      fontFamily: FONT_FAMILIES.montserrat,
      fontStyle: 'bold',
      fontSize: 22,
      lineHeight: 1,
      letterSpacing: 2,
      align: 'center',
    }),
    text({
      id: 'name',
      name: 'Name',
      x: 44,
      y: 54,
      width: 368,
      text: pick(locale, 'Alva Berg', 'Alex Smith'),
      fontFamily: FONT_FAMILIES.caveat,
      fontStyle: 'bold',
      fontSize: 76,
      lineHeight: 1,
      align: 'center',
    }),
    symbol({
      id: 'heart',
      name: 'Heart',
      icon: 'heart',
      x: 206,
      y: 164,
      size: 44,
      strokeWidth: 2.4,
    }),
  ]),
});
