/**
 * Symbols are squares. This is the square that covers a rectangular drawing area, centred on it,
 * so a block that is symmetric about its middle stays symmetric for the composer's centring.
 * Path coordinates inside the symbol are `x - left`, `y - top` with `viewBox = side`, so one
 * viewBox unit is one dot.
 */
export interface SquareFrame {
  left: number;
  top: number;
  side: number;
}

export function squareFrame(
  x: number,
  y: number,
  width: number,
  height: number,
  pad = 0,
): SquareFrame {
  const side = Math.max(width, height) + 2 * pad;
  return {
    left: x + width / 2 - side / 2,
    top: y + height / 2 - side / 2,
    side,
  };
}

/** Number as short path text. */
export function num(value: number): string {
  return String(Math.round(value * 100) / 100);
}
