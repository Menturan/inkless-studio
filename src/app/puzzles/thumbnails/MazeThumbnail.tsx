const INK = '#141414';

/** A small square maze (chooser card). */
export function MazeThumbnail() {
  return (
    <svg width="60" height="60" viewBox="0 0 60 60" fill="none" stroke={INK} aria-hidden="true">
      <path
        d="M6 6h48v48H6zM6 14h16M30 6v16h-8M14 22v16h16M38 14h8v24M22 46h24M14 46v8M38 30h-8v8"
        strokeWidth="1.8"
      />
    </svg>
  );
}
