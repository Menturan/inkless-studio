/** A static picture of a word scramble print for the chooser card. */
export function WordScrambleThumbnail() {
  return (
    <svg width="60" height="60" viewBox="0 0 60 60" fill="none" stroke="#141414" aria-hidden>
      {(
        [
          [22, 'L O S'],
          [40, 'G R N E'],
        ] as const
      ).map(([y, letters]) => (
        <text
          key={letters}
          x="30"
          y={y}
          fontSize="9"
          fontFamily="IBM Plex Mono"
          fontWeight="600"
          fill="#141414"
          stroke="none"
          textAnchor="middle"
        >
          {letters}
        </text>
      ))}
      <path d="M14 46h32" strokeWidth="0.8" />
    </svg>
  );
}
