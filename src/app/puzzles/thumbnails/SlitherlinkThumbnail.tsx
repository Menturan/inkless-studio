const INK = '#141414';

/** Dots, a loop and three clues (chooser card). */
export function SlitherlinkThumbnail() {
  const dots = [0, 1, 2, 3, 4].flatMap((r) => [0, 1, 2, 3, 4].map((c) => [8 + c * 11, 8 + r * 11]));
  const clue = (x: number, y: number, text: string) => (
    <text
      key={text + String(x)}
      x={x}
      y={y}
      fontSize="6"
      fontFamily="Inter"
      fontWeight="700"
      fill={INK}
      stroke="none"
      textAnchor="middle"
    >
      {text}
    </text>
  );
  return (
    <svg width="60" height="60" viewBox="0 0 60 60" fill="none" stroke={INK} aria-hidden="true">
      {dots.map(([x, y]) => (
        <circle key={`${String(x)}-${String(y)}`} cx={x} cy={y} r="1.3" fill={INK} stroke="none" />
      ))}
      <path d="M8 8h22v11h11v22H19V30H8z" strokeWidth="1.6" />
      {clue(13.5, 16, '3')}
      {clue(35.5, 27, '2')}
      {clue(24.5, 38, '1')}
    </svg>
  );
}
