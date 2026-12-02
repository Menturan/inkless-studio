const BLOCKS: readonly (readonly [number, number])[] = [
  [0, 2],
  [1, 4],
  [3, 0],
  [3, 1],
  [4, 3],
  [5, 5],
  [2, 5],
];
const ORIGIN = 4;
const SIZE = 52;
const CELL = SIZE / 6;

/** A static picture of a crossword print for the chooser card. */
export function CrosswordThumbnail() {
  return (
    <svg width="60" height="60" viewBox="0 0 60 60" fill="none" stroke="#141414" aria-hidden>
      <rect x={ORIGIN} y={ORIGIN} width={SIZE} height={SIZE} strokeWidth="1.6" />
      {[1, 2, 3, 4, 5].map((i) => (
        <path
          key={i}
          d={`M${String(ORIGIN + i * CELL)} ${String(ORIGIN)}v${String(SIZE)}M${String(ORIGIN)} ${String(ORIGIN + i * CELL)}h${String(SIZE)}`}
          strokeWidth="0.6"
        />
      ))}
      {BLOCKS.map(([row, column]) => (
        <rect
          key={`${String(row)}-${String(column)}`}
          x={ORIGIN + column * CELL}
          y={ORIGIN + row * CELL}
          width="8.7"
          height="8.7"
          fill="#141414"
          stroke="none"
        />
      ))}
      {(
        [
          [7, 10.5, '1'],
          [24.3, 10.5, '2'],
          [7, 19, '3'],
        ] as const
      ).map(([x, y, digit]) => (
        <text
          key={digit}
          x={x}
          y={y}
          fontSize="4"
          fontFamily="Inter"
          fontWeight="700"
          fill="#141414"
          stroke="none"
          textAnchor="middle"
        >
          {digit}
        </text>
      ))}
    </svg>
  );
}
