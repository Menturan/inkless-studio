import { FONT_FAMILIES } from '../fonts/catalogue';
import { formatForProfile } from '../media/geometry';
import { content, line, symbol, text } from './builders';
import { pick, type TemplateFactory } from './locale';
import { profileById } from './profiles';

// 400 × 240 dots, printed x = 8 … 392: keep inside x = 14 … 386.
export const giftTag: TemplateFactory = (locale) => ({
  id: 'gift-tag',
  name: 'Gift tag',
  description: 'To and from lines with a gift symbol.',
  category: 'cozy',
  content: content('Gift tag', formatForProfile(profileById('sticker-50x30')), [
    symbol({ id: 'gift', name: 'Gift', icon: 'gift', x: 316, y: 18, size: 64, strokeWidth: 2.2 }),
    text({
      id: 'to',
      name: 'To',
      x: 24,
      y: 36,
      width: 120,
      text: pick(locale, 'Till:', 'To:'),
      fontFamily: FONT_FAMILIES.fredoka,
      fontStyle: 'bold',
      fontSize: 36,
      lineHeight: 1,
    }),
    line({
      id: 'to-rule',
      name: 'To line',
      x: 150,
      y: 74,
      dx: 150,
      dy: 0,
      strokeWidth: 3,
      dashed: true,
    }),
    text({
      id: 'from',
      name: 'From',
      x: 24,
      y: 140,
      width: 120,
      text: pick(locale, 'Från:', 'From:'),
      fontFamily: FONT_FAMILIES.fredoka,
      fontStyle: 'bold',
      fontSize: 36,
      lineHeight: 1,
    }),
    line({
      id: 'from-rule',
      name: 'From line',
      x: 150,
      y: 178,
      dx: 226,
      dy: 0,
      strokeWidth: 3,
      dashed: true,
    }),
  ]),
});
