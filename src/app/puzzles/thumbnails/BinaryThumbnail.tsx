const INK = '#141414';
const DIGITS: Record<number, string> = {
  0: '1',
  3: '0',
  8: '1',
  13: '0',
  17: '0',
  20: '1',
  27: '1',
  31: '0',
  34: '1',
};

/** A 6 × 6 grid with a few digits (chooser card). */
export function BinaryThumbnail() {
  const cell = 52 / 6;
  return (
    <svg width="60" height="60" viewBox="0 0 60 60" fill="none" stroke={INK} aria-hidden="true">
      <rect x="4" y="4" width="52" height="52" strokeWidth="1.6" />
      {[1, 2, 3, 4, 5].map((i) => (
        <path
          key={i}
          d={`M${String(4 + i * cell)} 4v52M4 ${String(4 + i * cell)}h52`}
          strokeWidth=".6"
        />
      ))}
      {Object.entries(DIGITS).map(([index, digit]) => {
        const i = Number(index);
        return (
          <text
            key={index}
            x={8.3 + (i % 6) * 8.7}
            y={10.8 + Math.floor(i / 6) * 8.7}
            fontSize="6"
            fontFamily="Inter"
            fontWeight="700"
            fill={INK}
            stroke="none"
            textAnchor="middle"
          >
            {digit}
          </text>
        );
      })}
    </svg>
  );
}
