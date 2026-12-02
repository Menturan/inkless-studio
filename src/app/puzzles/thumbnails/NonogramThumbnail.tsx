/** Filled cells of the 5 × 5 picture as [row, column]. */
const FILLED = [
  [0, 2],
  [1, 1],
  [1, 2],
  [1, 3],
  [2, 0],
  [2, 1],
  [2, 2],
  [2, 3],
  [2, 4],
  [3, 1],
  [3, 3],
  [4, 1],
  [4, 3],
] as const;
const ORIGIN = 14;
const SIDE = 40;
const CELL = SIDE / 5;

const CLUES = [
  { x: 9, y: 20, text: '1' },
  { x: 9, y: 28, text: '3' },
  { x: 9, y: 36, text: '5' },
  { x: 18, y: 10, text: '1' },
  { x: 26, y: 10, text: '4' },
] as const;

/** A static picture of a nonogram print for the chooser card. */
export function NonogramThumbnail() {
  const lines = [1, 2, 3, 4];
  return (
    <svg width="60" height="60" viewBox="0 0 60 60" fill="none" stroke="#141414" aria-hidden="true">
      <rect x={ORIGIN} y={ORIGIN} width={SIDE} height={SIDE} strokeWidth="1.6" />
      {lines.map((i) => (
        <path
          key={i}
          d={`M${String(ORIGIN + i * CELL)} ${String(ORIGIN)}v${String(SIDE)}M${String(ORIGIN)} ${String(ORIGIN + i * CELL)}h${String(SIDE)}`}
          strokeWidth="0.6"
        />
      ))}
      {FILLED.map(([row, column]) => (
        <rect
          key={`${String(row)}-${String(column)}`}
          x={ORIGIN + column * CELL}
          y={ORIGIN + row * CELL}
          width={CELL}
          height={CELL}
          fill="#141414"
          stroke="none"
        />
      ))}
      {CLUES.map((clue) => (
        <text
          key={`${String(clue.x)}-${String(clue.y)}`}
          x={clue.x}
          y={clue.y}
          fontSize="5"
          fontFamily="Inter"
          fontWeight="700"
          fill="#141414"
          stroke="none"
          textAnchor="middle"
        >
          {clue.text}
        </text>
      ))}
    </svg>
  );
}
