const INK = '#141414';

/** Two boards with a few marks (chooser card). */
export function TicTacToeThumbnail() {
  return (
    <svg width="60" height="60" viewBox="0 0 60 60" fill="none" stroke={INK} aria-hidden="true">
      <path
        d="M10 4v20M18 4v20M2 10h24M2 18h24M42 4v20M50 4v20M34 10h24M34 18h24M10 36v20M18 36v20M2 42h24M2 50h24M42 36v20M50 36v20M34 42h24M34 50h24"
        strokeWidth="1.2"
      />
      <path d="M4 4l4 4M8 4 4 8M44 12l4 4M48 12l-4 4" strokeWidth="1.2" />
      <circle cx="22" cy="22" r="2.2" strokeWidth="1.2" />
    </svg>
  );
}
