import { FONT_FAMILIES } from '../fonts/catalogue';
import { formatForProfile } from '../media/geometry';
import { content, line, symbol, text } from './builders';
import { pick, type TemplateFactory } from './locale';
import { profileById } from './profiles';

// 456 × 240 dots, printed x = 36 … 420.
export const fragile: TemplateFactory = (locale) => ({
  id: 'fragile',
  name: 'Fragile',
  description: 'A glass symbol, a fragile warning and a "this side up" arrow.',
  category: 'shop',
  content: content('Fragile', formatForProfile(profileById('sticker-57x30')), [
    symbol({ id: 'glass', name: 'Glass', icon: 'glass', x: 44, y: 20, size: 80, strokeWidth: 2.2 }),
    text({
      id: 'warning',
      name: 'Warning',
      x: 140,
      y: 38,
      width: 272,
      text: pick(locale, 'ÖMTÅLIGT', 'FRAGILE'),
      fontFamily: FONT_FAMILIES.archivoBlack,
      fontSize: 56,
      lineHeight: 1,
    }),
    line({ id: 'divider', name: 'Divider', x: 44, y: 120, dx: 368, dy: 0, strokeWidth: 5 }),
    symbol({
      id: 'arrow',
      name: 'Arrow up',
      icon: 'arrowUp',
      x: 44,
      y: 142,
      size: 56,
      strokeWidth: 2.8,
    }),
    text({
      id: 'this-side-up',
      name: 'This side up',
      x: 112,
      y: 156,
      width: 300,
      text: pick(locale, 'Denna sida upp', 'This side up'),
      fontFamily: FONT_FAMILIES.rubik,
      fontStyle: 'bold',
      fontSize: 34,
      lineHeight: 1,
    }),
  ]),
});
