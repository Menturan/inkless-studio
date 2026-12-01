import { FONT_FAMILIES } from '../fonts/catalogue';
import { formatForProfile } from '../media/geometry';
import { content, line, text } from './builders';
import { pick, type TemplateFactory } from './locale';
import { profileById } from './profiles';

// 320 × 240 dots.
export const priceTag: TemplateFactory = (locale) => ({
  id: 'price-tag',
  name: 'Price tag',
  description: 'A big price over the product name.',
  category: 'shop',
  content: content('Price tag', formatForProfile(profileById('sticker-40x30')), [
    text({
      id: 'price',
      name: 'Price',
      x: 12,
      y: 22,
      width: 296,
      text: pick(locale, '29 kr', '$4.99'),
      fontFamily: FONT_FAMILIES.archivoBlack,
      fontSize: 84,
      lineHeight: 1,
      align: 'center',
    }),
    line({ id: 'divider', name: 'Divider', x: 24, y: 130, dx: 272, dy: 0, strokeWidth: 4 }),
    text({
      id: 'product',
      name: 'Product',
      x: 12,
      y: 146,
      width: 296,
      text: pick(locale, 'Äpplen', 'Apples'),
      fontFamily: FONT_FAMILIES.rubik,
      fontStyle: 'bold',
      fontSize: 36,
      lineHeight: 1,
      align: 'center',
    }),
    text({
      id: 'unit',
      name: 'Unit',
      x: 12,
      y: 192,
      width: 296,
      text: pick(locale, 'per kg', 'per lb'),
      fontFamily: FONT_FAMILIES.montserrat,
      fontSize: 24,
      lineHeight: 1,
      align: 'center',
    }),
  ]),
});
