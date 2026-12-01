import { FONT_FAMILIES } from '../fonts/catalogue';
import { formatForProfile } from '../media/geometry';
import { content, line, text } from './builders';
import { pick, type TemplateFactory } from './locale';
import { profileById } from './profiles';

// 456 × 240 dots, printed x = 36 … 420.
export const storageBox: TemplateFactory = (locale) => ({
  id: 'storage-box',
  name: 'Storage box',
  description: 'A big title and the contents of a storage box.',
  category: 'storage',
  content: content('Storage box', formatForProfile(profileById('sticker-57x30')), [
    text({
      id: 'title',
      name: 'Title',
      x: 44,
      y: 16,
      width: 368,
      text: pick(locale, 'Vinterkläder', 'Winter clothes'),
      fontFamily: FONT_FAMILIES.archivoBlack,
      fontSize: 44,
      lineHeight: 1,
    }),
    line({ id: 'divider', name: 'Divider', x: 44, y: 74, dx: 368, dy: 0, strokeWidth: 5 }),
    text({
      id: 'contents',
      name: 'Contents',
      x: 44,
      y: 92,
      width: 368,
      text: pick(
        locale,
        'Mössor och vantar\nHalsdukar\nStövlar',
        'Hats and gloves\nScarves\nBoots',
      ),
      fontFamily: FONT_FAMILIES.rubik,
      fontSize: 30,
      lineHeight: 1.3,
    }),
  ]),
});
