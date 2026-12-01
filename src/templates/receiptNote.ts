import { FONT_FAMILIES } from '../fonts/catalogue';
import { content, line, text } from './builders';
import { pick, type TemplateFactory } from './locale';

/** Monospace characters that fit the 352-dot text column at 24 dots (14.4 dots each). */
const COLUMNS = 24;

function row(left: string, right: string): string {
  return left.padEnd(COLUMNS - right.length) + right;
}

const mono = { fontFamily: FONT_FAMILIES.ibmPlexMono, lineHeight: 1.4 } as const;

export const receiptNote: TemplateFactory = (locale) => ({
  id: 'receipt-note',
  name: 'Receipt note',
  description: 'A note in the style of a till receipt, in a monospace font.',
  category: 'lists',
  content: content('Receipt note', { kind: 'strip', lengthDots: 440 }, [
    text({
      id: 'title',
      name: 'Title',
      x: 16,
      y: 20,
      width: 352,
      text: pick(locale, 'ANTECKNING', 'NOTE'),
      ...mono,
      fontStyle: 'bold',
      fontSize: 40,
      lineHeight: 1,
      align: 'center',
    }),
    line({ id: 'rule-top', name: 'Top rule', x: 16, y: 76, dx: 352, dy: 0, dashed: true }),
    text({
      id: 'meta',
      name: 'Date and recipient',
      x: 16,
      y: 92,
      width: 352,
      text: `${row(pick(locale, 'DATUM', 'DATE'), '____________')}\n${row(pick(locale, 'TILL', 'FOR'), '____________')}`,
      ...mono,
      fontSize: 24,
    }),
    line({ id: 'rule-middle', name: 'Middle rule', x: 16, y: 176, dx: 352, dy: 0, dashed: true }),
    text({
      id: 'items',
      name: 'Items',
      x: 16,
      y: 192,
      width: 352,
      text: pick(
        locale,
        [row('1x Kaffe', '3,50'), row('2x Kaka', '4,00'), row('1x Gott humör', '0,00')],
        [row('1x Coffee', '3.50'), row('2x Cookie', '4.00'), row('1x Good vibes', '0.00')],
      ).join('\n'),
      ...mono,
      fontSize: 24,
    }),
    line({ id: 'rule-total', name: 'Total rule', x: 16, y: 308, dx: 352, dy: 0, dashed: true }),
    text({
      id: 'total',
      name: 'Total',
      x: 16,
      y: 322,
      width: 352,
      text: pick(locale, row('SUMMA', '7,50'), row('TOTAL', '7.50')),
      ...mono,
      fontStyle: 'bold',
      fontSize: 24,
      lineHeight: 1.2,
    }),
    line({ id: 'rule-bottom', name: 'Bottom rule', x: 16, y: 366, dx: 352, dy: 0, dashed: true }),
    text({
      id: 'thanks',
      name: 'Thank you',
      x: 16,
      y: 384,
      width: 352,
      text: pick(locale, 'TACK SÅ MYCKET', 'THANK YOU'),
      ...mono,
      fontStyle: 'bold',
      fontSize: 26,
      lineHeight: 1,
      align: 'center',
    }),
  ]),
});
