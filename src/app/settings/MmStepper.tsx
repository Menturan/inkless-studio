import { ActionIcon, Group, NumberInput, Stack, Text } from '@mantine/core';
import { IconMinus, IconPlus } from '@tabler/icons-react';
import { SURFACES } from '../../theme';

const STEP_MM = 0.1;

function round1(value: number): number {
  return Math.round(value * 10) / 10;
}

interface MmStepperProps {
  label: string;
  description: string;
  value: number;
  min: number;
  max: number;
  onChange: (value: number) => void;
}

/** A millimetre value with − and + buttons that move it by 0.1 mm. */
export function MmStepper({ label, description, value, min, max, onChange }: MmStepperProps) {
  const set = (next: number) => {
    onChange(Math.min(max, Math.max(min, round1(next))));
  };
  return (
    <Stack gap={4}>
      <Text size="sm" fw={600}>
        {label}
      </Text>
      <Group gap={8} wrap="nowrap">
        <ActionIcon
          variant="default"
          size={44}
          radius={12}
          aria-label={`Decrease ${label.toLowerCase()} by 0.1 mm`}
          disabled={value <= min}
          onClick={() => {
            set(value - STEP_MM);
          }}
        >
          <IconMinus size={18} />
        </ActionIcon>
        <NumberInput
          aria-label={label}
          value={value}
          min={min}
          max={max}
          step={STEP_MM}
          decimalScale={1}
          fixedDecimalScale
          hideControls
          suffix=" mm"
          size="md"
          styles={{
            input: { textAlign: 'center', fontFamily: 'var(--mantine-font-family-monospace)' },
          }}
          onChange={(next) => {
            if (typeof next === 'number') set(next);
          }}
          style={{ flexGrow: 1 }}
        />
        <ActionIcon
          variant="default"
          size={44}
          radius={12}
          aria-label={`Increase ${label.toLowerCase()} by 0.1 mm`}
          disabled={value >= max}
          onClick={() => {
            set(value + STEP_MM);
          }}
        >
          <IconPlus size={18} />
        </ActionIcon>
      </Group>
      <Text size="xs" c={SURFACES.muted}>
        {description}
      </Text>
    </Stack>
  );
}
