import { FONT_FAMILIES } from '../fonts/catalogue';
import { formatForProfile } from '../media/geometry';
import { content, line, text } from './builders';
import { profileById } from './profiles';
import { pick, type TemplateFactory } from './locale';

// 400 dots wide, printed x = 8 … 392.
export const nameTag: TemplateFactory = (locale) => ({
  id: 'name-tag',
  name: 'Name tag',
  description: 'A "Hello, my name is" badge with a big marker name.',
  category: 'names',
  content: content('Name tag', formatForProfile(profileById('sticker-50x30')), [
    text({
      id: 'greeting',
      name: 'Greeting',
      x: 14,
      y: 6,
      width: 372,
      text: pick(locale, 'HEJ, jag heter', 'HELLO, my name is'),
      fontFamily: FONT_FAMILIES.spaceGrotesk,
      fontStyle: 'bold',
      fontSize: 30,
      lineHeight: 1,
      align: 'center',
      fill: 'white',
      background: 'black',
      padding: 10,
    }),
    text({
      id: 'name',
      name: 'Name',
      x: 14,
      y: 84,
      width: 372,
      text: pick(locale, 'Alva', 'Alex'),
      fontFamily: FONT_FAMILIES.permanentMarker,
      fontSize: 84,
      lineHeight: 1,
      align: 'center',
    }),
    line({
      id: 'divider',
      name: 'Divider',
      x: 30,
      y: 188,
      dx: 340,
      dy: 0,
      strokeWidth: 3,
      dashed: true,
    }),
    text({
      id: 'note',
      name: 'Note',
      x: 14,
      y: 198,
      width: 372,
      text: pick(locale, 'Fråga mig om cyklar', 'Ask me about bikes'),
      fontSize: 26,
      lineHeight: 1,
      align: 'center',
    }),
  ]),
});
