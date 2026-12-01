import { FONT_FAMILIES } from '../fonts/catalogue';
import { formatForProfile } from '../media/geometry';
import { content, shape, symbol, text } from './builders';
import { pick, type TemplateFactory } from './locale';
import { profileById } from './profiles';

// 320 × 320 dots, a circle (see jamSticker.ts).
export const freshlyBaked: TemplateFactory = (locale) => ({
  id: 'freshly-baked',
  name: 'Freshly baked',
  description: 'A round sticker for baked goods.',
  category: 'cozy',
  content: content('Freshly baked', formatForProfile(profileById('sticker-round-40')), [
    shape({
      id: 'outer-ring',
      name: 'Outer ring',
      shape: 'ellipse',
      x: 6,
      y: 6,
      width: 308,
      height: 308,
      strokeWidth: 4,
    }),
    shape({
      id: 'inner-ring',
      name: 'Inner ring',
      shape: 'ellipse',
      x: 24,
      y: 24,
      width: 272,
      height: 272,
      strokeWidth: 2,
      dashed: true,
    }),
    text({
      id: 'headline',
      name: 'Headline',
      x: 38,
      y: 84,
      width: 244,
      text: pick(locale, 'Nybakat', 'Fresh baked'),
      fontFamily: FONT_FAMILIES.pacifico,
      fontSize: 48,
      lineHeight: 1,
      align: 'center',
    }),
    text({
      id: 'product',
      name: 'Product',
      x: 30,
      y: 152,
      width: 260,
      text: pick(locale, 'Kanelbullar', 'Cinnamon buns'),
      fontFamily: FONT_FAMILIES.rubik,
      fontStyle: 'bold',
      fontSize: 34,
      lineHeight: 1,
      align: 'center',
    }),
    symbol({
      id: 'heart',
      name: 'Heart',
      icon: 'heart',
      x: 140,
      y: 200,
      size: 40,
      strokeWidth: 2.4,
    }),
  ]),
});
