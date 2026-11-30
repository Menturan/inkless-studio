import { NumberInput, Text, type NumberInputProps } from '@mantine/core';
import { useState, type ReactNode } from 'react';
import { SURFACES } from '../../../theme';
import { useGestureGroup } from '../useGestureGroup';

export function SectionLabel({ children }: { children: ReactNode }) {
  return (
    <Text fz={11} fw={600} c={SURFACES.muted} style={{ letterSpacing: '0.06em' }}>
      {typeof children === 'string' ? children.toUpperCase() : children}
    </Text>
  );
}

interface NumberFieldProps extends Omit<NumberInputProps, 'value' | 'onChange'> {
  value: number;
  /** Called with each valid number while typing. */
  onCommit: (value: number) => void;
}

/**
 * A number field that lets the user type freely (a half-typed "1." is kept) and writes every
 * valid number as it is typed. A typing session is one undo step.
 */
export function NumberField({ value, onCommit, onBlur, onFocus, ...props }: NumberFieldProps) {
  const [draft, setDraft] = useState<string | number | null>(null);
  const gesture = useGestureGroup();
  return (
    <NumberInput
      size="sm"
      hideControls
      {...props}
      value={draft ?? value}
      onChange={(next) => {
        setDraft(next);
        if (typeof next === 'number') onCommit(next);
      }}
      onFocus={(event) => {
        gesture.onFocus();
        onFocus?.(event);
      }}
      onBlur={(event) => {
        setDraft(null);
        gesture.onBlur();
        onBlur?.(event);
      }}
    />
  );
}
