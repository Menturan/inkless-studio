import { useEffect, useRef, type CSSProperties } from 'react';

/** Draws a canvas into a canvas of its own, pixel for pixel (no smoothing when enlarged). */
export function BitmapCanvas({
  source,
  style,
  label,
}: {
  source: HTMLCanvasElement | null;
  style?: CSSProperties;
  label: string;
}) {
  const target = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    const canvas = target.current;
    if (canvas === null || source === null) return;
    canvas.width = source.width;
    canvas.height = source.height;
    canvas.getContext('2d')?.drawImage(source, 0, 0);
  }, [source]);
  return (
    <canvas
      ref={target}
      role="img"
      aria-label={label}
      style={{ imageRendering: 'pixelated', ...style }}
    />
  );
}
