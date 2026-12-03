import { describe, expect, it } from 'vitest';
import { documentContentSchema } from '../document/schema';
import type { DocElement, TextElement } from '../document/schema';
import { estimateModuleCount } from '../features/qr/scannability';
import { composePuzzle } from './compose';
import { sudoku } from './sudoku/definition';
import type { ComposeInput } from './types';

const BASE: ComposeInput = {
  puzzle: sudoku,
  settings: { level: 'medium' },
  code: 'K7Q2',
  heading: 'Sunday sudoku',
  footer: 'Good luck',
  printRules: false,
  answers: 'none',
  deviceLocale: 'en',
  printableWidthDots: 384,
  dotsPerMm: 8,
  part: 'puzzle',
  answersLink: null,
};

function compose(patch: Partial<ComposeInput> = {}) {
  return composePuzzle({ ...BASE, ...patch });
}

function texts(elements: readonly DocElement[]): TextElement[] {
  return elements.filter((e): e is TextElement => e.type === 'text');
}

function textNamed(elements: readonly DocElement[], name: string): TextElement | undefined {
  return texts(elements).find((t) => t.name === name);
}

function length(result: ReturnType<typeof compose>): number {
  return result.content.format.kind === 'strip' ? result.content.format.lengthDots : -1;
}

describe('composePuzzle', () => {
  it('produces a valid strip named after the puzzle and code', () => {
    const result = compose();
    expect(documentContentSchema.safeParse(result.content).success).toBe(true);
    expect(result.content.name).toBe('Sudoku K7Q2');
    expect(result.content.format.kind).toBe('strip');
    expect(result.lengthMm * 8).toBe(length(result));
    expect(Number.isInteger(length(result))).toBe(true);
  });

  it('is deterministic and gives unique element ids', () => {
    const a = compose();
    expect(compose()).toEqual(a);
    const ids = a.content.elements.map((e) => e.id);
    expect(new Set(ids).size).toBe(ids.length);
  });

  it('stacks heading, puzzle and footer in order with 2.5 mm spacing', () => {
    const { elements } = compose().content;
    const heading = textNamed(elements, 'Heading');
    const footer = textNamed(elements, 'Footer');
    const border = elements.find((e) => e.type === 'shape' && e.name === 'Grid border');
    if (!heading || !footer || !border) throw new Error('missing parts');
    expect(heading.y).toBeLessThan(border.y);
    expect(border.y).toBeLessThan(footer.y);
    const gap = 20;
    const gridBottom = border.y + (border.type === 'shape' ? border.height : 0);
    expect(footer.y - gridBottom).toBe(gap + 2);
    expect(heading.x).toBe(16);
    expect(heading.width).toBe(384 - 32);
  });

  it('skips empty heading and footer', () => {
    const { elements } = compose({ heading: '  ', footer: '' }).content;
    expect(textNamed(elements, 'Heading')).toBeUndefined();
    expect(textNamed(elements, 'Footer')).toBeUndefined();
  });

  it('adds a rules box on request, in the print language', () => {
    const off = compose();
    const on = compose({ printRules: true, deviceLocale: 'sv' });
    expect(textNamed(off.content.elements, 'Rules')).toBeUndefined();
    expect(textNamed(on.content.elements, 'Rules title')?.text).toBe('SÅ HÄR SPELAR DU');
    expect(textNamed(on.content.elements, 'Rules')?.text).toContain('3×3');
    expect(length(on)).toBeGreaterThan(length(off));
  });

  it('prints answers at the bottom behind a tear line, at half size', () => {
    const none = compose();
    const bottom = compose({ answers: 'bottom' });
    const { elements } = bottom.content;
    expect(textNamed(elements, 'Answers label')?.text).toBe('ANSWERS');
    expect(elements.some((e) => e.type === 'line' && e.dashed)).toBe(true);
    expect(length(bottom)).toBeGreaterThan(length(none) + 150);
    expect(elements.length).toBeLessThanOrEqual(500);
    expect(documentContentSchema.safeParse(bottom.content).success).toBe(true);
    const label = textNamed(elements, 'Answers label');
    const footer = textNamed(elements, 'Footer');
    if (!footer || !label) throw new Error('missing');
    expect(label.y).toBeGreaterThan(footer.y);
    expect(
      textNamed(
        compose({ answers: 'bottom', deviceLocale: 'sv' }).content.elements,
        'Answers label',
      )?.text,
    ).toBe('FACIT');
  });

  it('adds nothing for answers mode separate on the puzzle part', () => {
    expect(compose({ answers: 'separate' }).content.elements).toEqual(compose().content.elements);
  });

  it('builds the answers part with the same puzzle', () => {
    const puzzlePart = compose();
    const answers = compose({ part: 'answers' });
    expect(documentContentSchema.safeParse(answers.content).success).toBe(true);
    expect(textNamed(answers.content.elements, 'Heading')?.text).toBe('Answers');
    expect(textNamed(answers.content.elements, 'Puzzle heading')?.text).toBe('Sunday sudoku');
    expect(textNamed(answers.content.elements, 'Footer')).toBeUndefined();
    const cells = (r: typeof puzzlePart) =>
      texts(r.content.elements).filter((t) => t.name === 'Cell');
    const bold = cells(answers).filter((t) => t.fontStyle === 'bold');
    // The bold givens of the answers are exactly the digits printed in the puzzle.
    expect(bold.map((t) => [t.x, t.text])).toEqual(cells(puzzlePart).map((t) => [t.x, t.text]));
    expect(texts(answers.content.elements).filter((t) => t.name === 'Cell')).toHaveLength(81);
    expect(
      textNamed(compose({ part: 'answers', deviceLocale: 'sv' }).content.elements, 'Heading')?.text,
    ).toBe('Facit');
  });

  it('changes with the code', () => {
    expect(compose({ code: 'AAAA' }).content.elements).not.toEqual(compose().content.elements);
  });

  it('prints no puzzle code anywhere, in either part and either language', () => {
    for (const part of ['puzzle', 'answers'] as const) {
      for (const deviceLocale of ['en', 'sv'] as const) {
        const all = texts(compose({ part, deviceLocale, answers: 'bottom' }).content.elements)
          .map((t) => t.text)
          .join('\n');
        expect(all).not.toMatch(/K7Q2|PUZZLE|PUSSEL/);
      }
    }
  });

  describe('QR code for the answers', () => {
    const LINK = 'https://example.org/inkless-studio/#/puzzles/sudoku/answers?p=abc';

    function qrElements(result: ReturnType<typeof compose>) {
      return result.content.elements.flatMap((e) => (e.type === 'qr' ? [e] : []));
    }

    it('adds one qr element sized at 3 dots per module, with the caption to its right', () => {
      const result = compose({ answersLink: LINK });
      const [qr, ...rest] = qrElements(result);
      if (!qr) throw new Error('no qr');
      expect(rest).toHaveLength(0);
      expect(qr.content).toEqual({ kind: 'url', url: LINK });
      expect(qr.style.errorCorrection).toBe('M');
      expect(qr.style.margin).toBe(2);
      expect(qr.size).toBe((estimateModuleCount(LINK, 'M') + 4) * 3);
      const caption = textNamed(result.content.elements, 'Answers QR caption');
      if (!caption) throw new Error('no caption');
      expect(caption.text).toBe('Scan for the answers');
      expect(caption.fontStyle).toBe('bold');
      expect(caption.x).toBeGreaterThan(qr.x + qr.size - 1);
      const footer = textNamed(result.content.elements, 'Footer');
      expect(qr.y).toBeGreaterThan(footer?.y ?? Infinity);
      expect(documentContentSchema.safeParse(result.content).success).toBe(true);
      expect(length(result)).toBeGreaterThan(length(compose()));
    });

    it('is centred as a whole and the caption is vertically centred on the code', () => {
      const result = compose({ answersLink: LINK });
      const [qr] = qrElements(result);
      const caption = textNamed(result.content.elements, 'Answers QR caption');
      if (!qr || !caption) throw new Error('missing');
      const left = qr.x;
      const right = caption.x + caption.width;
      expect(Math.abs(left - (384 - right))).toBeLessThanOrEqual(1);
      expect(caption.y).toBeGreaterThan(qr.y);
      expect(caption.y).toBeLessThan(qr.y + qr.size / 2);
    });

    it('prints the caption in Swedish', () => {
      const result = compose({ answersLink: LINK, deviceLocale: 'sv' });
      expect(textNamed(result.content.elements, 'Answers QR caption')?.text).toBe(
        'Skanna för facit',
      );
    });

    it('is left out for answers at the bottom, for the answers part and for a kind without answers', () => {
      expect(qrElements(compose({ answersLink: LINK, answers: 'bottom' }))).toHaveLength(0);
      expect(qrElements(compose({ answersLink: LINK, part: 'answers' }))).toHaveLength(0);
      expect(
        qrElements(compose({ answersLink: LINK, puzzle: { ...sudoku, hasAnswers: false } })),
      ).toHaveLength(0);
      expect(qrElements(compose({ answersLink: LINK, answers: 'separate' }))).toHaveLength(1);
      expect(qrElements(compose({ answersLink: null }))).toHaveLength(0);
    });

    it('fits a version 13 link on the strip', () => {
      const long = `https://example.org/${'x'.repeat(300)}`;
      const result = compose({ answersLink: long });
      expect(documentContentSchema.safeParse(result.content).success).toBe(true);
      const [qr] = qrElements(result);
      expect(qr?.size).toBeLessThanOrEqual(352);
    });
  });
});
