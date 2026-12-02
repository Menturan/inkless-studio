const LETTERS = 'SOLMÅNEKRVINDPLBREGNTSTJÄRNAOMOLNXI';

/** A static picture of a word search print for the chooser card. */
export function WordSearchThumbnail() {
  return (
    <svg width="60" height="60" viewBox="0 0 60 60" fill="none" stroke="#141414" aria-hidden>
      {Array.from({ length: 36 }, (_, index) => (
        <text
          key={index}
          x={9 + (index % 6) * 8.4}
          y={12 + Math.floor(index / 6) * 8.4}
          fontSize="6"
          fontFamily="IBM Plex Mono"
          fill="#141414"
          stroke="none"
          textAnchor="middle"
        >
          {LETTERS.charAt(index % LETTERS.length)}
        </text>
      ))}
      <rect x="4" y="5" width="27" height="9" rx="4.5" strokeWidth="1" />
    </svg>
  );
}
