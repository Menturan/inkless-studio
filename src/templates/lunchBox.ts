import { FONT_FAMILIES } from '../fonts/catalogue';
import { formatForProfile } from '../media/geometry';
import { content, symbol, text } from './builders';
import { pick, type TemplateFactory } from './locale';
import { profileById } from './profiles';

// 456 × 200 dots, printed x = 36 … 420.
export const lunchBox: TemplateFactory = (locale) => ({
  id: 'lunch-box',
  name: 'Lunch box',
  description: 'A name in handwriting with a star.',
  category: 'kitchen',
  content: content('Lunch box', formatForProfile(profileById('sticker-57x25')), [
    text({
      id: 'name',
      name: 'Name',
      x: 44,
      y: 24,
      width: 270,
      text: pick(locale, 'Alva', 'Alex'),
      fontFamily: FONT_FAMILIES.caveat,
      fontStyle: 'bold',
      fontSize: 96,
      lineHeight: 1,
    }),
    symbol({ id: 'star', name: 'Star', icon: 'star', x: 330, y: 30, size: 80, strokeWidth: 2.4 }),
    text({
      id: 'caption',
      name: 'Caption',
      x: 44,
      y: 144,
      width: 368,
      text: pick(locale, 'Matlåda', 'Lunch box'),
      fontFamily: FONT_FAMILIES.fredoka,
      fontStyle: 'bold',
      fontSize: 30,
      lineHeight: 1,
    }),
  ]),
});
