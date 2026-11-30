import type { CSSProperties } from 'react';
import { SURFACES } from '../../theme';

/** The white, hairline-bordered card every list row and button-card uses. */
export const CARD_STYLE: CSSProperties = {
  display: 'flex',
  alignItems: 'center',
  gap: 12,
  width: '100%',
  minHeight: 56,
  padding: '8px 14px',
  background: SURFACES.card,
  border: `1px solid ${SURFACES.line}`,
  borderRadius: 16,
  textAlign: 'left',
};

export const INK = '#141414';
