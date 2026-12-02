import type { DocElement } from '../../document/schema';
import {
  FONT_BODY,
  FONT_DISPLAY,
  THICK_LINE,
  lineElement,
  rectElement,
  stackBlocks,
  textElement,
} from '../layoutKit';
import { PathData, linesSymbol, pathSymbol } from '../tic-tac-toe/pathSymbol';
import type { Block, LayoutContext, PrintLocale } from '../types';

export const BATTLESHIP_SIZES = [8, 10] as const;
export type BattleshipSize = (typeof BATTLESHIP_SIZES)[number];

/** [count, length] per ship class. */
export const FLEETS: Record<BattleshipSize, readonly (readonly [number, number])[]> = {
  10: [
    [1, 5],
    [1, 4],
    [2, 3],
    [1, 2],
  ],
  8: [
    [1, 4],
    [2, 3],
    [1, 2],
  ],
};

const COLUMN_LETTERS = 'ABCDEFGHIJ';
const CAPTION_SIZE = 20;
const TITLE_SIZE = 30;
const SECTION_GAP = 16;
const SHIP_CELL = 22;

const TEXT: Record<PrintLocale, { player: string; fleet: string; shots: string; ships: string }> = {
  sv: { player: 'Spelare', fleet: 'Min flotta', shots: 'Mina skott', ships: 'Fartyg' },
  en: { player: 'Player', fleet: 'My fleet', shots: 'My shots', ships: 'Ships' },
};

export interface GridGeometry {
  cell: number;
  left: number;
  /** Width and height of the whole grid including its label row and column. */
  size: number;
}

export function gridGeometry(context: LayoutContext, size: BattleshipSize): GridGeometry {
  const cell = Math.floor((context.width - THICK_LINE) / (size + 1));
  const total = cell * (size + 1);
  return { cell, left: Math.floor((context.width - total) / 2), size: total };
}

/** One labelled grid: letters on top, numbers on the left, a play area of size × size cells. */
function labelledGrid(context: LayoutContext, size: BattleshipSize): Block {
  const g = gridGeometry(context, size);
  const elements: DocElement[] = [];
  const top = THICK_LINE / 2;
  const fontSize = Math.min(22, Math.floor(g.cell * 0.62));
  const labelY = (row: number): number => top + row * g.cell + (g.cell - fontSize) / 2;
  const area = { x: g.left + g.cell, y: top + g.cell, side: g.cell * size };
  const inner = Array.from({ length: size - 1 }, (_, i) => (i + 1) * g.cell);
  elements.push(
    linesSymbol(context, {
      x: area.x,
      y: area.y,
      width: area.side,
      height: area.side,
      verticals: inner,
      horizontals: inner,
      strokeWidth: 2,
      name: 'Grid lines',
    }),
    rectElement(context, {
      x: area.x,
      y: area.y,
      width: area.side,
      height: area.side,
      stroke: 'black',
      strokeWidth: THICK_LINE,
      name: 'Grid border',
    }),
  );
  for (let i = 0; i < size; i++) {
    elements.push(
      textElement(context, {
        x: area.x + i * g.cell,
        y: labelY(0),
        width: g.cell,
        text: COLUMN_LETTERS.charAt(i),
        fontSize,
        fontFamily: FONT_DISPLAY,
        fontStyle: 'bold',
        align: 'center',
        lineHeight: 1,
        name: 'Column letter',
      }),
      textElement(context, {
        x: g.left,
        y: labelY(i + 1),
        width: g.cell,
        text: String(i + 1),
        fontSize,
        fontFamily: FONT_DISPLAY,
        fontStyle: 'bold',
        align: 'center',
        lineHeight: 1,
        name: 'Row number',
      }),
    );
  }
  return { elements, height: g.size + THICK_LINE / 2 };
}

function captionBlock(context: LayoutContext, text: string, fontSize: number): Block {
  return {
    elements: [
      textElement(context, {
        x: 0,
        y: 0,
        width: context.width,
        text,
        fontSize,
        fontFamily: FONT_DISPLAY,
        fontStyle: 'bold',
        align: 'center',
        lineHeight: 1,
        name: 'Caption',
      }),
    ],
    height: fontSize,
  };
}

/** The fleet: a row per ship class with its count and the ships drawn as segmented bars. */
function fleetBlock(context: LayoutContext, size: BattleshipSize, heading: string): Block {
  const fleet = FLEETS[size];
  const rowHeight = SHIP_CELL + 12;
  const countWidth = 44;
  const elements: DocElement[] = [];
  const bars = new PathData();
  const widest = Math.max(
    ...fleet.map(([count, length]) => count * length * SHIP_CELL + (count - 1) * 10),
  );
  const left = Math.floor((context.width - (countWidth + 8 + widest)) / 2);
  fleet.forEach(([count, length], row) => {
    const y = row * rowHeight;
    elements.push(
      textElement(context, {
        x: left,
        y: y + (SHIP_CELL - 20) / 2,
        width: countWidth,
        text: `${String(count)}×`,
        fontSize: 20,
        fontFamily: FONT_BODY,
        fontStyle: 'bold',
        align: 'right',
        lineHeight: 1,
        name: 'Ship count',
      }),
    );
    for (let ship = 0; ship < count; ship++) {
      const x = left + countWidth + 8 + ship * (length * SHIP_CELL + 10);
      bars.rect(x, y, length * SHIP_CELL, SHIP_CELL);
      for (let k = 1; k < length; k++)
        bars.segment(x + k * SHIP_CELL, y, x + k * SHIP_CELL, y + SHIP_CELL);
    }
  });
  const barsHeight = fleet.length * rowHeight - 12;
  elements.push(
    pathSymbol(context, {
      x: 0,
      y: 0,
      width: context.width,
      height: barsHeight,
      path: bars,
      mode: 'stroke',
      strokeWidth: 3,
      name: 'Ships',
    }),
  );
  return stackBlocks(
    [captionBlock(context, heading, CAPTION_SIZE), { elements, height: barsHeight }],
    10,
  );
}

function sheetBlock(context: LayoutContext, size: BattleshipSize, player: number): Block {
  const text = TEXT[context.locale];
  return stackBlocks(
    [
      captionBlock(context, `${text.player} ${String(player)}`, TITLE_SIZE),
      captionBlock(context, text.fleet, CAPTION_SIZE),
      labelledGrid(context, size),
      captionBlock(context, text.shots, CAPTION_SIZE),
      labelledGrid(context, size),
      fleetBlock(context, size, text.ships),
    ],
    SECTION_GAP,
  );
}

function tearLine(context: LayoutContext): Block {
  const gap = 18;
  return {
    elements: [
      lineElement(context, {
        x1: 0,
        y1: gap,
        x2: context.width,
        y2: gap,
        strokeWidth: 2,
        dashed: true,
        name: 'Tear line',
      }),
    ],
    height: gap * 2,
  };
}

/** Two sheets one after another with a dashed tear line between them. */
export function battleshipBlock(context: LayoutContext, size: BattleshipSize): Block {
  return stackBlocks(
    [sheetBlock(context, size, 1), tearLine(context), sheetBlock(context, size, 2)],
    0,
  );
}

/** "1×5, 1×4, 2×3, 1×2" for notes and tests. */
export function fleetSummary(size: BattleshipSize): string {
  return FLEETS[size].map(([count, length]) => `${String(count)}×${String(length)}`).join(', ');
}
