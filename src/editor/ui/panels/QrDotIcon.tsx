import type { QrStyle } from '../../../document/schema';

type DotType = QrStyle['dotType'];

/** A tiny picture of what a dot type looks like: a 2 × 2 block of modules. */
export function QrDotIcon({ type }: { type: DotType }) {
  const round = type === 'dots';
  const radius =
    type === 'rounded' || type === 'classy-rounded' ? 2.4 : type === 'extra-rounded' ? 3.6 : 0;
  const cells: [number, number][] = [
    [3, 3],
    [13, 3],
    [3, 13],
    [13, 13],
  ];
  return (
    <svg width="24" height="24" viewBox="0 0 24 24" aria-hidden="true">
      {cells.map(([x, y]) =>
        round ? (
          <circle
            key={`${String(x)}-${String(y)}`}
            cx={x + 4}
            cy={y + 4}
            r={4}
            fill="currentColor"
          />
        ) : (
          <rect
            key={`${String(x)}-${String(y)}`}
            x={x}
            y={y}
            width={8}
            height={8}
            rx={radius}
            fill="currentColor"
            transform={type === 'classy' || type === 'classy-rounded' ? `skewX(-8)` : undefined}
          />
        ),
      )}
    </svg>
  );
}
