const INK = '#141414';

/** A grid with two ships and a marked miss (chooser card). */
export function BattleshipThumbnail() {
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
      <rect x="12.7" y="12.7" width="26" height="8.7" rx="4" fill={INK} stroke="none" />
      <rect x="38.7" y="30" width="8.7" height="17.4" rx="4" fill={INK} stroke="none" />
      <path d="M6 40l5 5M11 40l-5 5" strokeWidth="1.2" />
    </svg>
  );
}
