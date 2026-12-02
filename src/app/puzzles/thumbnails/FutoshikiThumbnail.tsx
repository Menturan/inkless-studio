const PITCH = 13.5;
const CELLS = [0, 1, 2, 3];

/** A static picture of a futoshiki print for the chooser card. */
export function FutoshikiThumbnail() {
  return (
    <svg width="60" height="60" viewBox="0 0 60 60" fill="none" stroke="#141414" aria-hidden="true">
      {CELLS.flatMap((row) =>
        CELLS.map((column) => (
          <rect
            key={`${String(row)}-${String(column)}`}
            x={5 + column * PITCH}
            y={5 + row * PITCH}
            width="9"
            height="9"
            strokeWidth="1"
          />
        )),
      )}
      <text
        x="9.5"
        y="12"
        fontSize="6"
        fontFamily="Inter"
        fontWeight="700"
        fill="#141414"
        stroke="none"
        textAnchor="middle"
      >
        3
      </text>
      {/* "<" between the first two cells of row 1, ">" in row 2, "∨" below the third cell of row 1. */}
      <path d="M17.6 6.6l-2.4 2.9 2.4 2.9" strokeWidth="1" />
      <path d="M31.1 20.1l2.4 2.9-2.4 2.9" strokeWidth="1" />
      <path d="M20.4 15.6l2.1 2.4 2.1-2.4" strokeWidth="1" />
    </svg>
  );
}
