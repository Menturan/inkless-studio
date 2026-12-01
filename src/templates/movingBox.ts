import { FONT_FAMILIES } from '../fonts/catalogue';
import { content, line, shape, symbol, text } from './builders';
import { pick, type TemplateFactory } from './locale';

const FIRST_ROW_Y = 284;
const ROW_PITCH = 56;
const ITEMS = {
  sv: ['Kastruller', 'Tallrikar', 'Glas', '', ''],
  en: ['Pots', 'Plates', 'Glasses', '', ''],
} as const;

// 80 mm long: a box symbol and its number, the room, and a contents list with blank lines.
export const movingBox: TemplateFactory = (locale) => ({
  id: 'moving-box',
  name: 'Moving box',
  description: 'Box number, room and a contents list for a moving box.',
  category: 'storage',
  content: content('Moving box', { kind: 'strip', lengthDots: 640 }, [
    symbol({ id: 'box', name: 'Box', icon: 'box', x: 24, y: 24, size: 80, strokeWidth: 2.2 }),
    text({
      id: 'title',
      name: 'Title',
      x: 116,
      y: 52,
      width: 252,
      text: pick(locale, 'FLYTTKARTONG 3', 'MOVING BOX 3'),
      fontFamily: FONT_FAMILIES.archivoBlack,
      fontSize: 30,
      lineHeight: 1,
    }),
    text({
      id: 'room',
      name: 'Room',
      x: 24,
      y: 140,
      width: 336,
      text: pick(locale, 'Kök', 'Kitchen'),
      fontFamily: FONT_FAMILIES.rubik,
      fontStyle: 'bold',
      fontSize: 72,
      lineHeight: 1,
      align: 'center',
    }),
    line({ id: 'divider', name: 'Divider', x: 24, y: 240, dx: 336, dy: 0, strokeWidth: 6 }),
    text({
      id: 'caption',
      name: 'Contents caption',
      x: 24,
      y: 254,
      width: 336,
      text: pick(locale, 'INNEHÅLL', 'CONTENTS'),
      fontFamily: FONT_FAMILIES.montserrat,
      fontStyle: 'bold',
      fontSize: 22,
      lineHeight: 1,
      letterSpacing: 2,
    }),
    ...ITEMS[locale].flatMap((item, index) => {
      const y = FIRST_ROW_Y + index * ROW_PITCH;
      const n = String(index + 1);
      return [
        shape({
          id: `bullet-${n}`,
          name: `Bullet ${n}`,
          shape: 'ellipse',
          x: 28,
          y: y + 14,
          width: 16,
          height: 16,
          fill: 'black',
          strokeWidth: 0,
        }),
        item === ''
          ? line({
              id: `rule-${n}`,
              name: `Blank line ${n}`,
              x: 60,
              y: y + 40,
              dx: 296,
              dy: 0,
              strokeWidth: 2,
              dashed: true,
            })
          : text({
              id: `item-${n}`,
              name: `Item ${n}`,
              x: 60,
              y: y + 4,
              width: 296,
              text: item,
              fontFamily: FONT_FAMILIES.rubik,
              fontSize: 32,
              lineHeight: 1,
            }),
      ];
    }),
  ]),
});
