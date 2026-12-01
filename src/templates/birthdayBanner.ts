import { FONT_FAMILIES } from '../fonts/catalogue';
import { content, shape, text } from './builders';
import { pick, type TemplateFactory } from './locale';

// A banner is designed landscape: 1400 dots long (175 mm) and 384 dots high.
export const birthdayBanner: TemplateFactory = (locale) => ({
  id: 'birthday-banner',
  name: 'Birthday banner',
  description: 'Big letters that print along the roll.',
  category: 'banners',
  content: content('Birthday banner', { kind: 'banner', lengthDots: 1400 }, [
    shape({
      id: 'border',
      name: 'Border',
      shape: 'rect',
      x: 8,
      y: 8,
      width: 1384,
      height: 368,
      strokeWidth: 6,
      cornerRadius: 24,
      dashed: true,
    }),
    text({
      id: 'headline',
      name: 'Headline',
      x: 40,
      // The Swedish headline is longer, so it is set smaller and centred on the same line.
      y: pick(locale, 75, 30),
      width: 1320,
      text: pick(locale, 'GRATTIS PÅ FÖDELSEDAGEN', 'HAPPY BIRTHDAY'),
      fontFamily: FONT_FAMILIES.bebasNeue,
      fontSize: pick(locale, 120, 210),
      lineHeight: 1,
      align: 'center',
    }),
    shape({
      id: 'star-left',
      name: 'Left star',
      shape: 'star',
      x: 430,
      y: 270,
      width: 70,
      height: 70,
      fill: 'black',
      strokeWidth: 0,
    }),
    text({
      id: 'wish',
      name: 'Wish',
      x: 520,
      y: 272,
      width: 360,
      text: pick(locale, 'Önska något!', 'Make a wish!'),
      fontFamily: FONT_FAMILIES.bebasNeue,
      fontSize: 66,
      lineHeight: 1,
      align: 'center',
    }),
    shape({
      id: 'star-right',
      name: 'Right star',
      shape: 'star',
      x: 900,
      y: 270,
      width: 70,
      height: 70,
      fill: 'black',
      strokeWidth: 0,
    }),
  ]),
});
