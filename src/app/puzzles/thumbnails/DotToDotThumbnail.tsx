const INK = '#141414';
const POINTS: readonly (readonly [number, number])[] = [
  [30, 8],
  [44, 20],
  [50, 38],
  [38, 52],
  [22, 52],
  [10, 38],
  [16, 20],
];

/** Numbered dots with the first lines drawn (chooser card). */
export function DotToDotThumbnail() {
  return (
    <svg width="60" height="60" viewBox="0 0 60 60" fill="none" stroke={INK} aria-hidden="true">
      <path d="M30 8 44 20 50 38 38 52" strokeWidth="1" />
      {POINTS.map(([x, y], index) => (
        <g key={index}>
          <circle cx={x} cy={y} r="1.6" fill={INK} stroke="none" />
          <text
            x={x + 4}
            y={y - 2}
            fontSize="5"
            fontFamily="Inter"
            fontWeight="700"
            fill={INK}
            stroke="none"
            textAnchor="middle"
          >
            {index + 1}
          </text>
        </g>
      ))}
    </svg>
  );
}
