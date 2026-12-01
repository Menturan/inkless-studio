import { FONT_FAMILIES } from '../fonts/catalogue';
import { formatForProfile } from '../media/geometry';
import { content, symbol, text } from './builders';
import { type TemplateFactory } from './locale';
import { profileById } from './profiles';

// 320 × 240 dots.
export const cableTag: TemplateFactory = () => ({
  id: 'cable-tag',
  name: 'Cable tag',
  description: 'Says what a cable belongs to and where it plugs in.',
  category: 'storage',
  content: content('Cable tag', formatForProfile(profileById('sticker-40x30')), [
    symbol({ id: 'plug', name: 'Plug', icon: 'plug', x: 128, y: 12, size: 64, strokeWidth: 2.2 }),
    text({
      id: 'device',
      name: 'Device',
      x: 12,
      y: 82,
      width: 296,
      text: 'TV',
      fontFamily: FONT_FAMILIES.archivoBlack,
      fontSize: 84,
      lineHeight: 1,
      align: 'center',
    }),
    text({
      id: 'port',
      name: 'Port',
      x: 12,
      y: 180,
      width: 296,
      text: 'HDMI 1',
      fontFamily: FONT_FAMILIES.rubik,
      fontStyle: 'bold',
      fontSize: 40,
      lineHeight: 1,
      align: 'center',
    }),
  ]),
});
