/**
 * Stacks heading, rules, the puzzle, footer, the QR code for the answers and the answers into a strip design
 * (spec: docs/design/puzzles.md, "Composing the strip").
 */
import { DEFAULT_QR_STYLE } from '../features/qr/defaults';
import { estimateModuleCount } from '../features/qr/scannability';
import { DEFAULT_PRINT_SETTINGS, SCHEMA_VERSION } from '../document/schema';
import type { DocElement } from '../document/schema';
import { seedFor } from './code';
import {
  FONT_BODY,
  FONT_DISPLAY,
  THIN_LINE,
  estimateTextHeight,
  horizontalExtent,
  lineElement,
  offsetBlock,
  rectElement,
  scaleBlock,
  textElement,
} from './layoutKit';
import { printedText } from './printedText';
import { createRandom } from './random';
import type { Block, ComposeInput, ComposedPuzzle, LayoutContext, PrintLocale } from './types';

const SIDE_MARGIN_MM = 2;
const SPACING_MM = 2.5;
const BOTTOM_MARGIN_MM = 4;
/** Room for half of a thick border above the first element. */
const TOP_PAD = 4;
const HEADING_SIZE = 36;
const SMALL_HEADING_SIZE = 22;
const BODY_SIZE = 24;
const RULES_SIZE = 20;
const RULES_TITLE_SIZE = 18;
const RULES_PADDING = 10;
/** Average glyph width of the rules text (regular body font), in em; measured on the printed rules. */
const RULES_GLYPH_WIDTH = 0.54;
const LABEL_SIZE = 18;
const QR_DOTS_PER_MODULE = 3;
const QR_CAPTION_SIZE = 20;
const QR_GAP = 10;
const ANSWERS_SCALE = 0.5;

interface Section {
  elements: DocElement[];
  height: number;
}

/** Share of the font size an average bold glyph of the QR caption takes; errs a little wide. */
const QR_CAPTION_GLYPH = 0.62;

/** A QR code with its caption to the right, vertically centred; the row is centred as a whole. */
function answersQrRow(context: LayoutContext, locale: PrintLocale, link: string): Section {
  const size =
    (estimateModuleCount(link, DEFAULT_QR_STYLE.errorCorrection) + 2 * DEFAULT_QR_STYLE.margin) *
    QR_DOTS_PER_MODULE;
  const caption = printedText(locale).scanForAnswers;
  const available = Math.max(QR_CAPTION_SIZE, context.width - size - QR_GAP);
  const captionWidth = Math.min(
    available,
    Math.ceil(caption.length * QR_CAPTION_SIZE * QR_CAPTION_GLYPH),
  );
  const captionHeight = estimateTextHeight(
    caption,
    QR_CAPTION_SIZE,
    captionWidth,
    1.2,
    QR_CAPTION_GLYPH,
  );
  const height = Math.max(size, captionHeight);
  const row: Block = {
    height,
    elements: [
      {
        type: 'qr',
        id: context.newId(),
        name: 'Answers QR',
        x: 0,
        y: Math.floor((height - size) / 2),
        rotation: 0,
        locked: false,
        hidden: false,
        content: { kind: 'url', url: link },
        style: DEFAULT_QR_STYLE,
        size,
      },
      textElement(context, {
        x: size + QR_GAP,
        y: Math.floor((height - captionHeight) / 2),
        width: captionWidth,
        text: caption,
        fontSize: QR_CAPTION_SIZE,
        fontFamily: FONT_BODY,
        fontStyle: 'bold',
        name: 'Answers QR caption',
      }),
    ],
  };
  const placed = centred(row, context.width);
  return { elements: placed.elements, height };
}

function centredText(
  context: LayoutContext,
  text: string,
  fontSize: number,
  fontFamily: string,
  name: string,
  bold: boolean,
): Section {
  return {
    height: estimateTextHeight(text, fontSize, context.width, 1.2),
    elements: [
      textElement(context, {
        x: 0,
        y: 0,
        width: context.width,
        text,
        fontSize,
        fontFamily,
        fontStyle: bold ? 'bold' : 'normal',
        align: 'center',
        name,
      }),
    ],
  };
}

function rulesBox(context: LayoutContext, locale: PrintLocale, rules: string): Section {
  const inner = context.width - 2 * RULES_PADDING;
  const titleHeight = Math.ceil(RULES_TITLE_SIZE * 1.2);
  const textHeight = estimateTextHeight(rules, RULES_SIZE, inner, 1.25, RULES_GLYPH_WIDTH);
  const height = RULES_PADDING + titleHeight + 6 + textHeight + RULES_PADDING;
  return {
    height,
    elements: [
      rectElement(context, {
        x: 0,
        y: 0,
        width: context.width,
        height,
        stroke: 'black',
        strokeWidth: THIN_LINE,
        name: 'Rules box',
      }),
      textElement(context, {
        x: RULES_PADDING,
        y: RULES_PADDING,
        width: inner,
        text: printedText(locale).howToPlay,
        fontSize: RULES_TITLE_SIZE,
        fontFamily: FONT_DISPLAY,
        fontStyle: 'bold',
        letterSpacing: 1,
        name: 'Rules title',
      }),
      textElement(context, {
        x: RULES_PADDING,
        y: RULES_PADDING + titleHeight + 6,
        width: inner,
        text: rules,
        fontSize: RULES_SIZE,
        lineHeight: 1.25,
        name: 'Rules',
      }),
    ],
  };
}

/** The block centred horizontally in the usable width. */
function centred(block: Block, width: number): Block {
  const { left, right } = horizontalExtent(block);
  return offsetBlock(block, Math.round((width - (right - left)) / 2 - left), 0);
}

export function composePuzzle(input: ComposeInput): ComposedPuzzle {
  const { puzzle, code } = input;
  const dotsPerMm = input.dotsPerMm;
  const margin = Math.round(SIDE_MARGIN_MM * dotsPerMm);
  const gap = Math.round(SPACING_MM * dotsPerMm);
  let counter = 0;
  const context: LayoutContext = {
    width: input.printableWidthDots - 2 * margin,
    dotsPerMm,
    locale: puzzle.printLocale(input.settings, input.deviceLocale),
    newId: () => {
      counter += 1;
      return `e${String(counter)}`;
    },
  };
  const locale = context.locale;
  const text = printedText(locale);
  const build = puzzle.build(input.settings, createRandom(seedFor(puzzle.kind, code)), context);

  const sections: Section[] = [];
  if (input.part === 'answers') {
    sections.push(
      centredText(context, text.answersHeading, HEADING_SIZE, FONT_DISPLAY, 'Heading', true),
    );
    if (input.heading.trim() !== '') {
      sections.push(
        centredText(context, input.heading, SMALL_HEADING_SIZE, FONT_BODY, 'Puzzle heading', false),
      );
    }
    if (build.answers !== null) {
      const answers = centred(build.answers, context.width);
      sections.push({ elements: answers.elements, height: answers.height });
    }
  } else {
    if (input.heading.trim() !== '') {
      sections.push(
        centredText(context, input.heading, HEADING_SIZE, FONT_DISPLAY, 'Heading', true),
      );
    }
    if (input.printRules) {
      sections.push(rulesBox(context, locale, puzzle.rules(locale).text));
    }
    const block = centred(build.puzzle, context.width);
    sections.push({ elements: block.elements, height: block.height });
    if (input.footer.trim() !== '') {
      sections.push(centredText(context, input.footer, BODY_SIZE, FONT_BODY, 'Footer', false));
    }
    if (input.answersLink !== null && puzzle.hasAnswers && input.answers !== 'bottom') {
      sections.push(answersQrRow(context, locale, input.answersLink));
    }
    if (input.answers === 'bottom' && puzzle.hasAnswers && build.answers !== null) {
      const labelHeight = Math.ceil(LABEL_SIZE * 1.2);
      const small = centred(scaleBlock(build.answers, ANSWERS_SCALE), context.width);
      sections.push({
        height: 2 + 6 + labelHeight + 6 + small.height,
        elements: [
          lineElement(context, {
            x1: 0,
            y1: 1,
            x2: context.width,
            y2: 1,
            strokeWidth: THIN_LINE,
            dashed: true,
            name: 'Tear line',
          }),
          textElement(context, {
            x: 0,
            y: 8,
            width: context.width,
            text: text.answers,
            fontSize: LABEL_SIZE,
            fontFamily: FONT_DISPLAY,
            fontStyle: 'bold',
            letterSpacing: 1,
            align: 'center',
            name: 'Answers label',
          }),
          ...offsetBlock(small, 0, 8 + labelHeight + 6).elements,
        ],
      });
    }
  }

  const elements: DocElement[] = [];
  let y = TOP_PAD;
  sections.forEach((section, index) => {
    if (index > 0) y += gap;
    for (const element of offsetBlock({ elements: section.elements, height: 0 }, margin, y)
      .elements) {
      elements.push(element);
    }
    y += section.height;
  });
  const lengthDots = Math.ceil(y + BOTTOM_MARGIN_MM * dotsPerMm);
  const name = `${puzzle.name} ${code}`;
  return {
    content: {
      schemaVersion: SCHEMA_VERSION,
      name,
      format: { kind: 'strip', lengthDots },
      elements,
      printSettings: DEFAULT_PRINT_SETTINGS,
    },
    notes: build.notes,
    label: build.label,
    lengthMm: lengthDots / dotsPerMm,
  };
}
