import { FONT_FAMILIES } from '../fonts/catalogue';
import { formatForProfile } from '../media/geometry';
import { content, shape, text } from './builders';
import { profileById } from './profiles';
import { pick, type TemplateFactory } from './locale';

// 320 × 320 dots, a circle: text is placed where the circle is wide enough for it.
export const jamSticker: TemplateFactory = (locale) => ({
  id: 'jam-sticker',
  name: 'Homemade jam sticker',
  description: 'A round jar sticker in handwriting.',
  category: 'cozy',
  content: content('Homemade jam sticker', formatForProfile(profileById('sticker-round-40')), [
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
      x: 40,
      y: 92,
      width: 240,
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
      y: 160,
      width: 260,
      text: pick(locale, 'Jordgubbssylt', 'Strawberry Jam'),
      fontFamily: FONT_FAMILIES.caveat,
      fontSize: 40,
      lineHeight: 1,
      align: 'center',
    }),
    text({
      id: 'tagline',
      name: 'Tagline',
      x: 60,
      y: 218,
      width: 200,
      text: pick(locale, 'gjord med kärlek', 'made with love'),
      fontFamily: FONT_FAMILIES.caveat,
      fontSize: 26,
      lineHeight: 1,
      align: 'center',
    }),
    shape({
      id: 'heart',
      name: 'Heart',
      shape: 'heart',
      x: 146,
      y: 254,
      width: 28,
      height: 26,
      fill: 'black',
      strokeWidth: 0,
    }),
  ]),
});
