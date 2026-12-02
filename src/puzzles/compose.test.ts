import { describe, expect, it } from 'vitest';
import { documentContentSchema } from '../document/schema';
import type { DocElement, TextElement } from '../document/schema';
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

  it('stacks heading, puzzle, footer and code line in order with 2.5 mm spacing', () => {
    const { elements } = compose().content;
    const heading = textNamed(elements, 'Heading');
    const footer = textNamed(elements, 'Footer');
    const code = textNamed(elements, 'Code');
    const border = elements.find((e) => e.type === 'shape' && e.name === 'Grid border');
    if (!heading || !footer || !code || !border) throw new Error('missing parts');
    expect(heading.y).toBeLessThan(border.y);
    expect(border.y).toBeLessThan(footer.y);
    expect(footer.y).toBeLessThan(code.y);
    expect(code.text).toBe('MEDIUM · PUZZLE K7Q2');
    const gap = 20;
    // Footer follows the grid by the spacing; the code line follows the footer by it too.
    const gridBottom = border.y + (border.type === 'shape' ? border.height : 0);
    expect(footer.y - gridBottom).toBe(gap + 2);
    expect(code.y - footer.y).toBe(Math.ceil(24 * 1.2) + gap);
    expect(heading.x).toBe(16);
    expect(heading.width).toBe(384 - 32);
  });

  it('skips empty heading and footer', () => {
    const { elements } = compose({ heading: '  ', footer: '' }).content;
    expect(textNamed(elements, 'Heading')).toBeUndefined();
    expect(textNamed(elements, 'Footer')).toBeUndefined();
    expect(textNamed(elements, 'Code')).toBeDefined();
  });

  it('adds a rules box on request, in the print language', () => {
    const off = compose();
    const on = compose({ printRules: true, deviceLocale: 'sv' });
    expect(textNamed(off.content.elements, 'Rules')).toBeUndefined();
    expect(textNamed(on.content.elements, 'Rules title')?.text).toBe('SÅ HÄR SPELAR DU');
    expect(textNamed(on.content.elements, 'Rules')?.text).toContain('3×3');
    expect(textNamed(on.content.elements, 'Code')?.text).toBe('MEDEL · PUSSEL K7Q2');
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
    const code = textNamed(elements, 'Code');
    const label = textNamed(elements, 'Answers label');
    if (!code || !label) throw new Error('missing');
    expect(label.y).toBeGreaterThan(code.y);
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
    expect(textNamed(answers.content.elements, 'Code')?.text).toBe('MEDIUM · PUZZLE K7Q2');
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
});
