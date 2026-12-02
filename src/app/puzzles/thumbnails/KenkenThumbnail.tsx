const ORIGIN = 6;
const SIDE = 48;
const CELL = SIDE / 4;

const LABELS = [
  { x: 10.5, y: 13, text: '12×' },
  { x: 34, y: 13, text: '3−' },
  { x: 10, y: 37, text: '7+' },
] as const;

/** A static picture of a KenKen print for the chooser card. */
export function KenkenThumbnail() {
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
      <path d="M6 18h24V6M30 30H6M42 6v48M30 30v24" strokeWidth="2.2" />
      {LABELS.map((label) => (
        <text
          key={label.text}
          x={label.x}
          y={label.y}
          fontSize="5"
          fontFamily="Inter"
          fontWeight="700"
          fill="#141414"
          stroke="none"
          textAnchor="middle"
        >
          {label.text}
        </text>
      ))}
    </svg>
  );
}
