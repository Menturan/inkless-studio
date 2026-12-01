import { FONT_FAMILIES } from '../fonts/catalogue';
import { content, line, shape, text } from './builders';
import { pick, type TemplateFactory } from './locale';

const ROWS = {
  sv: ['Ring tandläkaren', 'Hämta paketet', 'Vattna blommorna', '', '', ''],
  en: ['Call the dentist', 'Pick up parcel', 'Water the plants', '', '', ''],
} as const;
const FIRST_ROW_Y = 124;
const ROW_PITCH = 62;

export const todoList: TemplateFactory = (locale) => ({
  id: 'todo-list',
  name: 'To-do list',
  description: 'A checklist strip with room for six tasks.',
  category: 'lists',
  content: content('To-do list', { kind: 'strip', lengthDots: 520 }, [
    text({
      id: 'title',
      name: 'Title',
      x: 24,
      y: 24,
      width: 336,
      text: pick(locale, 'ATT GÖRA', 'TO-DO'),
      fontFamily: FONT_FAMILIES.spaceGrotesk,
      fontStyle: 'bold',
      fontSize: 64,
      lineHeight: 1,
    }),
    line({ id: 'divider', name: 'Divider', x: 24, y: 104, dx: 336, dy: 0, strokeWidth: 4 }),
    ...ROWS[locale].flatMap((item, index) => {
      const y = FIRST_ROW_Y + index * ROW_PITCH;
      const n = String(index + 1);
      return [
        shape({
          id: `checkbox-${n}`,
          name: `Checkbox ${n}`,
          shape: 'rect',
          x: 24,
          y: y + 6,
          width: 34,
          height: 34,
          strokeWidth: 4,
          cornerRadius: 4,
        }),
        line({
          id: `rule-${n}`,
          name: `Rule ${n}`,
          x: 72,
          y: y + 50,
          dx: 288,
          dy: 0,
          strokeWidth: 2,
          dashed: true,
        }),
        ...(item === ''
          ? []
          : [
              text({
                id: `task-${n}`,
                name: `Task ${n}`,
                x: 72,
                y: y + 8,
                width: 288,
                text: item,
                fontSize: 28,
                lineHeight: 1,
              }),
            ]),
      ];
    }),
  ]),
});
