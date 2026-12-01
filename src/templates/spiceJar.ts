import { FONT_FAMILIES } from '../fonts/catalogue';
import { formatForProfile } from '../media/geometry';
import { content, line, text } from './builders';
import { pick, type TemplateFactory } from './locale';
import { profileById } from './profiles';

// Ø 30 mm: 240 × 240 dots, a circle.
export const spiceJar: TemplateFactory = (locale) => ({
  id: 'spice-jar',
  name: 'Spice jar',
  description: 'A round lid sticker with a big spice name.',
  category: 'kitchen',
  content: content('Spice jar', formatForProfile(profileById('sticker-round-30')), [
    text({
      id: 'name',
      name: 'Spice',
      x: 20,
      y: 70,
      width: 200,
      text: pick(locale, 'KANEL', 'CINNAMON'),
      fontFamily: FONT_FAMILIES.archivoBlack,
      fontSize: 44,
      lineHeight: 1,
      align: 'center',
    }),
    line({ id: 'divider', name: 'Divider', x: 80, y: 126, dx: 80, dy: 0, strokeWidth: 4 }),
    text({
      id: 'form',
      name: 'Form',
      x: 40,
      y: 138,
      width: 160,
      text: pick(locale, 'MALEN', 'GROUND'),
      fontFamily: FONT_FAMILIES.montserrat,
      fontStyle: 'bold',
      fontSize: 24,
      lineHeight: 1,
      letterSpacing: 2,
      align: 'center',
    }),
  ]),
});
