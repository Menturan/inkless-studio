const INK = '#141414';

/** A row of symbols over a small key (chooser card). */
export function SecretCodeThumbnail() {
  return (
    <svg width="60" height="60" viewBox="0 0 60 60" fill="none" stroke={INK} aria-hidden="true">
      <path d="M6 14 11 22H1z" fill={INK} stroke="none" transform="translate(5 -3)" />
      <circle cx="22" cy="17" r="4.5" strokeWidth="1.4" />
      <rect x="31" y="12.5" width="9" height="9" fill={INK} stroke="none" />
      <path d="M50 11.5 54.5 17 50 22.5 45.5 17z" strokeWidth="1.4" />
      <path d="M8 27h44" strokeWidth=".6" />
      <path d="M8 36h8M8 42h8M8 48h8" strokeWidth=".6" />
      <path d="M22 36h8M22 42h8M22 48h8" strokeWidth=".6" />
      <path d="M36 36h8M36 42h8M36 48h8" strokeWidth=".6" />
      <text
        x="12"
        y="35"
        fontSize="6"
        fontFamily="IBM Plex Mono"
        fontWeight="600"
        fill={INK}
        stroke="none"
        textAnchor="middle"
      >
        H
      </text>
      <text
        x="26"
        y="35"
        fontSize="6"
        fontFamily="IBM Plex Mono"
        fontWeight="600"
        fill={INK}
        stroke="none"
        textAnchor="middle"
      >
        E
      </text>
      <text
        x="40"
        y="35"
        fontSize="6"
        fontFamily="IBM Plex Mono"
        fontWeight="600"
        fill={INK}
        stroke="none"
        textAnchor="middle"
      >
        J
      </text>
    </svg>
  );
}
