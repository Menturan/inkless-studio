import { FONT_FAMILIES } from '../fonts/catalogue';
import { formatForProfile } from '../media/geometry';
import { content, line, text } from './builders';
import { pick, type TemplateFactory } from './locale';
import { profileById } from './profiles';

// 456 × 200 dots, printed x = 36 … 420: keep inside x = 44 … 412.
export const pantryJar: TemplateFactory = (locale) => ({
  id: 'pantry-jar',
  name: 'Pantry jar',
  description: 'Product name with a best-before date.',
  category: 'kitchen',
  content: content('Pantry jar', formatForProfile(profileById('sticker-57x25')), [
    text({
      id: 'product',
      name: 'Product name',
      x: 44,
      y: 20,
      width: 368,
      text: pick(locale, 'Havregryn', 'Oats'),
      fontFamily: FONT_FAMILIES.rubik,
      fontStyle: 'bold',
      fontSize: 64,
      lineHeight: 1,
    }),
    line({ id: 'divider', name: 'Divider', x: 44, y: 108, dx: 368, dy: 0, strokeWidth: 4 }),
    text({
      id: 'date',
      name: 'Best before',
      x: 44,
      y: 128,
      width: 368,
      text: pick(locale, 'BÄST FÖRE __ / __', 'BEST BEFORE __ / __'),
      fontFamily: FONT_FAMILIES.oswald,
      fontStyle: 'bold',
      fontSize: 30,
      lineHeight: 1,
    }),
  ]),
});
