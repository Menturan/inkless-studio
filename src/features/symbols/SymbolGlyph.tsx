import type { SymbolDrawing } from './types';

/** An icon drawn as inline SVG in the current text colour (the picker grid and previews). */
export function SymbolGlyph({
  drawing,
  size,
  strokeWidth = 2,
}: {
  drawing: Pick<SymbolDrawing, 'paths' | 'viewBox' | 'mode'>;
  size: number;
  strokeWidth?: number;
}) {
  const stroke = drawing.mode === 'stroke';
  return (
    <svg
      width={size}
      height={size}
      viewBox={`0 0 ${String(drawing.viewBox)} ${String(drawing.viewBox)}`}
      fill={stroke ? 'none' : 'currentColor'}
      stroke={stroke ? 'currentColor' : 'none'}
      strokeWidth={strokeWidth}
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      focusable="false"
    >
      {drawing.paths.map((path, index) => (
        <path key={index} d={path} />
      ))}
    </svg>
  );
}
