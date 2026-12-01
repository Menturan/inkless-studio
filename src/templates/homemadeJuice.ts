import { FONT_FAMILIES } from '../fonts/catalogue';
import { formatForProfile } from '../media/geometry';
import { content, shape, text } from './builders';
import { pick, type TemplateFactory } from './locale';
import { profileById } from './profiles';

// 320 × 320 dots, a circle (see jamSticker.ts).
export const homemadeJuice: TemplateFactory = (locale) => ({
  id: 'homemade-juice',
  name: 'Homemade juice',
  description: 'A round bottle sticker in handwriting.',
  category: 'cozy',
  content: content('Homemade juice', formatForProfile(profileById('sticker-round-40')), [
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
      y: 76,
      width: 244,
      text: pick(locale, 'Hemmagjord', 'Homemade'),
      fontFamily: FONT_FAMILIES.caveat,
      fontStyle: 'bold',
      fontSize: 52,
      lineHeight: 1,
      align: 'center',
    }),
    text({
      id: 'flavour',
      name: 'Flavour',
      x: 30,
      y: 142,
      width: 260,
      text: pick(locale, 'Fläderblomssaft', 'Elderflower'),
      fontFamily: FONT_FAMILIES.caveat,
      fontSize: 36,
      lineHeight: 1,
      align: 'center',
    }),
    text({
      id: 'year',
      name: 'Year',
      x: 110,
      y: 206,
      width: 100,
      text: '2026',
      fontFamily: FONT_FAMILIES.montserrat,
      fontStyle: 'bold',
      fontSize: 24,
      lineHeight: 1,
      letterSpacing: 2,
      align: 'center',
    }),
  ]),
});
