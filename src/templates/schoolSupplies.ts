import { FONT_FAMILIES } from '../fonts/catalogue';
import { formatForProfile } from '../media/geometry';
import { content, line, text } from './builders';
import { pick, type TemplateFactory } from './locale';
import { profileById } from './profiles';

// 320 × 240 dots.
export const schoolSupplies: TemplateFactory = (locale) => ({
  id: 'school-supplies',
  name: 'School supplies',
  description: 'A name and class for pencils, books and lunch boxes.',
  category: 'names',
  content: content('School supplies', formatForProfile(profileById('sticker-40x30')), [
    text({
      id: 'name',
      name: 'Name',
      x: 12,
      y: 36,
      width: 296,
      text: pick(locale, 'Alva', 'Alex'),
      fontFamily: FONT_FAMILIES.fredoka,
      fontStyle: 'bold',
      fontSize: 72,
      lineHeight: 1,
      align: 'center',
    }),
    line({
      id: 'divider',
      name: 'Divider',
      x: 24,
      y: 128,
      dx: 272,
      dy: 0,
      strokeWidth: 3,
      dashed: true,
    }),
    text({
      id: 'class',
      name: 'Class',
      x: 12,
      y: 148,
      width: 296,
      text: pick(locale, 'Klass 3B', 'Class 3B'),
      fontFamily: FONT_FAMILIES.rubik,
      fontStyle: 'bold',
      fontSize: 40,
      lineHeight: 1,
      align: 'center',
    }),
  ]),
});
