/** Digits of the picture, row by row; 0 is an empty cell. */
const GIVENS = [
  5, 3, 0, 0, 7, 0, 0, 0, 0, 6, 0, 0, 1, 9, 5, 0, 0, 0, 0, 9, 8, 0, 0, 0, 0, 6, 0, 8, 0, 0, 0, 6, 0,
  0, 0, 3, 4, 0, 0, 8, 0, 3, 0, 0, 1, 7, 0, 0, 0, 2, 0, 0, 0, 6, 0, 6, 0, 0, 0, 0, 2, 8, 0, 0, 0, 0,
  4, 1, 9, 0, 0, 5, 0, 0, 0, 0, 8, 0, 0, 7, 9,
];
const ORIGIN = 4;
const SIZE = 52;
const CELL = SIZE / 9;

/** A static picture of a Sudoku print for the chooser card. */
export function SudokuThumbnail() {
  const lines = [1, 2, 4, 5, 7, 8];
  return (
    <svg width="60" height="60" viewBox="0 0 60 60" fill="none" stroke="#141414" aria-hidden>
      <rect x={ORIGIN} y={ORIGIN} width={SIZE} height={SIZE} strokeWidth="1.6" />
      {lines.map((i) => (
        <path
          key={i}
          d={`M${String(ORIGIN + i * CELL)} ${String(ORIGIN)}v${String(SIZE)}M${String(ORIGIN)} ${String(ORIGIN + i * CELL)}h${String(SIZE)}`}
          strokeWidth="0.5"
        />
      ))}
      <path
        d={`M${String(ORIGIN + 3 * CELL)} ${String(ORIGIN)}v${String(SIZE)}M${String(ORIGIN + 6 * CELL)} ${String(ORIGIN)}v${String(SIZE)}M${String(ORIGIN)} ${String(ORIGIN + 3 * CELL)}h${String(SIZE)}M${String(ORIGIN)} ${String(ORIGIN + 6 * CELL)}h${String(SIZE)}`}
        strokeWidth="1.2"
      />
      {GIVENS.map((digit, index) =>
        digit === 0 ? null : (
          <text
            key={index}
            x={ORIGIN + (index % 9) * CELL + CELL / 2}
            y={ORIGIN + Math.floor(index / 9) * CELL + CELL / 2 + 1.8}
            fontSize="5"
            fontWeight="700"
            fill="#141414"
            stroke="none"
            textAnchor="middle"
          >
            {digit}
          </text>
        ),
      )}
    </svg>
  );
}
