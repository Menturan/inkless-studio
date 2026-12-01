import { FONT_FAMILIES } from '../fonts/catalogue';
import { formatForProfile } from '../media/geometry';
import { content, text } from './builders';
import { pick, type TemplateFactory } from './locale';
import { profileById } from './profiles';

// 320 × 240 dots.
export const openedOn: TemplateFactory = (locale) => ({
  id: 'opened-on',
  name: 'Opened on',
  description: 'A black "opened" banner above room for the date.',
  category: 'kitchen',
  content: content('Opened on', formatForProfile(profileById('sticker-40x30')), [
    text({
      id: 'banner',
      name: 'Opened banner',
      x: 12,
      y: 14,
      width: 296,
      text: pick(locale, 'ÖPPNAD', 'OPENED'),
      fontFamily: FONT_FAMILIES.archivoBlack,
      fontSize: 40,
      lineHeight: 1,
      align: 'center',
      fill: 'white',
      background: 'black',
      padding: 12,
    }),
    text({
      id: 'date',
      name: 'Date',
      x: 12,
      y: 116,
      width: 296,
      text: '__ / __',
      fontFamily: FONT_FAMILIES.rubik,
      fontStyle: 'bold',
      fontSize: 64,
      lineHeight: 1,
      align: 'center',
    }),
  ]),
});
