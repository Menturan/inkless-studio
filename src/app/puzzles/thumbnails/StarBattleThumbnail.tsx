const INK = '#141414';

/** A 5 × 5 grid with thick area borders and two stars (chooser card). */
export function StarBattleThumbnail() {
  const cell = 52 / 5;
  return (
    <svg width="60" height="60" viewBox="0 0 60 60" fill="none" stroke={INK} aria-hidden="true">
      <rect x="4" y="4" width="52" height="52" strokeWidth="1.6" />
      {[1, 2, 3, 4].map((i) => (
        <path
          key={i}
          d={`M${String(4 + i * cell)} 4v52M4 ${String(4 + i * cell)}h52`}
          strokeWidth=".6"
        />
      ))}
      <path d="M4 25h21v10h31M25 4v21M35 35v21M14.4 35v21" strokeWidth="2.2" />
      <path
        d="M19.6 5.8 21.1 10.6 26.2 10.7 22.1 13.7 23.6 18.5 19.6 15.6 15.6 18.5 17.1 13.7 13 10.7 18.1 10.6Z"
        fill={INK}
        stroke="none"
      />
      <path
        d="M40.4 36.8 41.9 41.6 47 41.7 42.9 44.7 44.4 49.5 40.4 46.6 36.4 49.5 37.9 44.7 33.8 41.7 38.9 41.6Z"
        fill={INK}
        stroke="none"
      />
    </svg>
  );
}
