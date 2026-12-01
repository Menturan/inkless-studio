import { FONT_FAMILIES } from '../fonts/catalogue';
import { formatForProfile } from '../media/geometry';
import { content, symbol, text } from './builders';
import { pick, type TemplateFactory } from './locale';
import { profileById } from './profiles';

// 456 × 200 dots, printed x = 36 … 420.
export const leftovers: TemplateFactory = (locale) => ({
  id: 'leftovers',
  name: 'Leftovers',
  description: 'A bowl symbol with the day it was cooked and the day to eat it by.',
  category: 'kitchen',
  content: content('Leftovers', formatForProfile(profileById('sticker-57x25')), [
    symbol({ id: 'bowl', name: 'Bowl', icon: 'bowl', x: 44, y: 14, size: 72, strokeWidth: 2.2 }),
    text({
      id: 'title',
      name: 'Title',
      x: 130,
      y: 24,
      width: 282,
      text: pick(locale, 'Rester', 'Leftovers'),
      fontFamily: FONT_FAMILIES.rubik,
      fontStyle: 'bold',
      fontSize: 50,
      lineHeight: 1,
    }),
    text({
      id: 'cooked',
      name: 'Cooked on',
      x: 44,
      y: 104,
      width: 368,
      text: pick(locale, 'Lagad __ / __', 'Cooked __ / __'),
      fontFamily: FONT_FAMILIES.rubik,
      fontSize: 32,
      lineHeight: 1,
    }),
    text({
      id: 'eat-by',
      name: 'Eat by',
      x: 44,
      y: 148,
      width: 368,
      text: pick(locale, 'Ät senast __ / __', 'Eat by __ / __'),
      fontFamily: FONT_FAMILIES.rubik,
      fontStyle: 'bold',
      fontSize: 32,
      lineHeight: 1,
    }),
  ]),
});
