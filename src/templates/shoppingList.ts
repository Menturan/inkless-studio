import { FONT_FAMILIES } from '../fonts/catalogue';
import { content, line, shape, text } from './builders';
import { pick, type TemplateFactory } from './locale';

const ITEMS = {
  sv: ['Mjölk', 'Ägg', 'Bröd', 'Äpplen', 'Kaffe', '', '', ''],
  en: ['Milk', 'Eggs', 'Bread', 'Apples', 'Coffee', '', '', ''],
} as const;
const FIRST_ROW_Y = 104;
const ROW_PITCH = 52;

export const shoppingList: TemplateFactory = (locale) => ({
  id: 'shopping-list',
  name: 'Shopping list',
  description: 'A bulleted list under a black header, with blank lines to fill in.',
  category: 'lists',
  content: content('Shopping list', { kind: 'strip', lengthDots: 540 }, [
    text({
      id: 'header',
      name: 'Header',
      x: 0,
      y: 0,
      width: 384,
      text: pick(locale, 'HANDLA', 'SHOPPING'),
      fontFamily: FONT_FAMILIES.robotoSlab,
      fontStyle: 'bold',
      fontSize: 48,
      lineHeight: 1,
      align: 'center',
      fill: 'white',
      background: 'black',
      padding: 14,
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
              y: y + 6,
              width: 296,
              text: item,
              fontFamily: FONT_FAMILIES.robotoSlab,
              fontSize: 32,
              lineHeight: 1,
            }),
      ];
    }),
  ]),
});
