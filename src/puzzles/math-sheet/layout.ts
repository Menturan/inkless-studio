import type { DocElement } from '../../document/schema';
import { FONT_BODY, lineElement, textElement } from '../layoutKit';
import type { Block, LayoutContext } from '../types';
import { expression, type Problem } from './generate';

const COLUMN_GAP = 24;
const BLANK = 46;
const BLANK_GAP = 8;
const GLYPH = 0.6;
const MIN_FONT = 18;
const MAX_FONT = 26;

export interface MathGeometry {
  fontSize: number;
  columnWidth: number;
  rows: number;
  rowPitch: number;
}

export function mathGeometry(context: LayoutContext, problems: readonly Problem[]): MathGeometry {
  const columnWidth = Math.floor((context.width - COLUMN_GAP) / 2);
  const longest = Math.max(...problems.map((problem) => expression(problem).length));
  const room = columnWidth - BLANK - BLANK_GAP;
  const fontSize = Math.max(MIN_FONT, Math.min(MAX_FONT, Math.floor(room / (longest * GLYPH))));
  return {
    fontSize,
    columnWidth,
    rows: Math.ceil(problems.length / 2),
    rowPitch: Math.round(fontSize * 2.1),
  };
}

/** The answers: each sum with its result in one line, as large as the column allows (it is printed at half size). */
function answersBlockOf(context: LayoutContext, problems: readonly Problem[]): Block {
  const columnWidth = Math.floor((context.width - COLUMN_GAP) / 2);
  const lines = problems.map((problem) => `${expression(problem)} ${String(problem.result)}`);
  const longest = Math.max(...lines.map((line) => line.length));
  const fontSize = Math.max(MIN_FONT, Math.min(28, Math.floor(columnWidth / (longest * GLYPH))));
  const rows = Math.ceil(problems.length / 2);
  const pitch = Math.round(fontSize * 1.6);
  const elements: DocElement[] = lines.map((line, index) => {
    const column = index < rows ? 0 : 1;
    const row = column === 0 ? index : index - rows;
    return textElement(context, {
      x: column * (columnWidth + COLUMN_GAP),
      y: row * pitch,
      width: columnWidth,
      text: line,
      fontSize,
      fontFamily: FONT_BODY,
      fontStyle: 'bold',
      lineHeight: 1,
      name: 'Answer',
    });
  });
  return { elements, height: rows * pitch - Math.round(fontSize * 0.6) };
}

function sheetBlock(context: LayoutContext, problems: readonly Problem[]): Block {
  const g = mathGeometry(context, problems);
  const elements: DocElement[] = [];
  problems.forEach((problem, index) => {
    const column = index < g.rows ? 0 : 1;
    const row = column === 0 ? index : index - g.rows;
    const left = column * (g.columnWidth + COLUMN_GAP);
    const top = row * g.rowPitch;
    const textWidth = g.columnWidth - BLANK - BLANK_GAP;
    elements.push(
      textElement(context, {
        x: left,
        y: top,
        width: textWidth,
        text: expression(problem),
        fontSize: g.fontSize,
        fontFamily: FONT_BODY,
        fontStyle: 'bold',
        align: 'right',
        lineHeight: 1,
        name: 'Sum',
      }),
    );
    const blankX = left + textWidth + BLANK_GAP;
    const lineY = top + g.fontSize + 4;
    elements.push(
      lineElement(context, {
        x1: blankX,
        y1: lineY,
        x2: blankX + BLANK,
        y2: lineY,
        strokeWidth: 2,
        name: 'Answer line',
      }),
    );
  });
  return { elements, height: g.rows * g.rowPitch - Math.round(g.fontSize * 0.6) };
}

export function mathPuzzleBlock(context: LayoutContext, problems: readonly Problem[]): Block {
  return sheetBlock(context, problems);
}

export function mathAnswersBlock(context: LayoutContext, problems: readonly Problem[]): Block {
  return answersBlockOf(context, problems);
}
