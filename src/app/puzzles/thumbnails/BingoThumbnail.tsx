const INK = '#141414';
const NUMBERS = [3, 18, 34, 52, 61, 9, 22, 0, 47, 70, 14, 27];

/** A 5 × 5 card with a few numbers and the free star (chooser card). */
export function BingoThumbnail() {
  const cell = 52 / 5;
  return (
    <svg width="60" height="60" viewBox="0 0 60 60" fill="none" stroke={INK} aria-hidden="true">
      <rect x="4" y="4" width="52" height="52" strokeWidth="1.6" />
      {[1, 2, 3, 4].map((i) => (
        <path
          key={i}
          d={`M${String(4 + i * cell)} 4v52M4 ${String(4 + i * cell)}h52`}
          strokeWidth=".6"
        />
      ))}
      {NUMBERS.map((value, index) => {
        const x = 9.2 + (index % 5) * cell;
        const y = 11 + Math.floor(index / 5) * cell;
        return value === 0 ? (
          <path
            key={index}
            d="m0-4.2 1.2 2.7 2.9.3-2.2 2 .7 2.9L0 2.2-2.6 3.7l.7-2.9-2.2-2 2.9-.3z"
            transform={`translate(${String(x)} ${String(y + 0.5)})`}
            fill={INK}
            stroke="none"
          />
        ) : (
          <text
            key={index}
            x={x}
            y={y}
            fontSize="5"
            fontFamily="Inter"
            fontWeight="700"
            fill={INK}
            stroke="none"
            textAnchor="middle"
          >
            {value}
          </text>
        );
      })}
    </svg>
  );
}
