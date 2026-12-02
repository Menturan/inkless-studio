const ORIGIN = 12;
const SIDE = 36;
const CELL = SIDE / 4;

const CLUES = [
  { x: 16.5, y: 9, text: '2' },
  { x: 25.5, y: 9, text: '1' },
  { x: 34.5, y: 9, text: '3' },
  { x: 7, y: 19, text: '1' },
  { x: 53, y: 28, text: '2' },
  { x: 25.5, y: 57, text: '4' },
] as const;

/** A static picture of a skyscrapers print for the chooser card. */
export function SkyscrapersThumbnail() {
  const lines = [1, 2, 3];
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
      {CLUES.map((clue) => (
        <text
          key={`${String(clue.x)}-${String(clue.y)}`}
          x={clue.x}
          y={clue.y}
          fontSize="6"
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
