const INK = '#141414';
const STEPS = [0, 1, 2, 3, 4, 5];

/** A square of dots with a few lines and an initial in a closed box (chooser card). */
export function DotsAndBoxesThumbnail() {
  return (
    <svg width="60" height="60" viewBox="0 0 60 60" fill="none" stroke={INK} aria-hidden="true">
      {STEPS.flatMap((row) =>
        STEPS.map((column) => (
          <circle
            key={`${String(row)}-${String(column)}`}
            cx={6 + column * 9.6}
            cy={6 + row * 9.6}
            r="1.3"
            fill={INK}
            stroke="none"
          />
        )),
      )}
      <path d="M6 6h19.2v9.6M15.6 25.2h9.6v9.6" strokeWidth="1.4" />
      <text
        x="10.8"
        y="13.5"
        fontSize="6"
        fontFamily="Inter"
        fontWeight="700"
        fill={INK}
        stroke="none"
        textAnchor="middle"
      >
        A
      </text>
    </svg>
  );
}
