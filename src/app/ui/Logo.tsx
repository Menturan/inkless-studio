/** The app mark: a receipt on an ink tile. */
export function Logo({ size = 30 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 30 30" aria-hidden="true">
      <rect width="30" height="30" rx="8" fill="#141414" />
      <path d="M9 7h12v14l-2-1.5-2 1.5-2-1.5-2 1.5-2-1.5-2 1.5z" fill="#F6F4EF" />
      <path d="M12 11h6M12 14h4" stroke="#141414" strokeWidth="1.6" strokeLinecap="round" />
    </svg>
  );
}
