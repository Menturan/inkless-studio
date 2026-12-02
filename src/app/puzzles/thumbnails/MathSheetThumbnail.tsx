const INK = '#141414';
const LINES = ['7 + 5 = ___', '12 − 4 = ___', '3 × 6 = ___', '20 ÷ 5 = ___'];

/** Four sums (chooser card). */
export function MathSheetThumbnail() {
  return (
    <svg width="60" height="60" viewBox="0 0 60 60" fill="none" stroke={INK} aria-hidden="true">
      {LINES.map((line, index) => (
        <text
          key={line}
          x="30"
          y={15 + index * 14}
          fontSize="6.5"
          fontFamily="Inter"
          fontWeight="700"
          fill={INK}
          stroke="none"
          textAnchor="middle"
        >
          {line}
        </text>
      ))}
    </svg>
  );
}
