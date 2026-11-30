import { NumberInput, SegmentedControl, Select, Stack, Text, TextInput } from '@mantine/core';
import { LABEL_SHAPES } from '../../media/types';
import { SURFACES } from '../../theme';
import type { RollFormField, RollFormValues } from './rollForm';

const SHAPE_LABELS = { rect: 'Rectangle', rounded: 'Rounded corners', circle: 'Circle' } as const;

interface RollDetailsFormProps {
  values: RollFormValues;
  errors: Partial<Record<RollFormField, string>>;
  /** Built-in rolls keep their size: only the calibration can change. */
  geometryLocked: boolean;
  onChange: (values: RollFormValues) => void;
}

/** Name, kind, size, gap and shape of a roll. */
export function RollDetailsForm({
  values,
  errors,
  geometryLocked,
  onChange,
}: RollDetailsFormProps) {
  const set = <K extends RollFormField>(key: K, value: RollFormValues[K]) => {
    onChange({ ...values, [key]: value });
  };
  const dieCut = values.kind === 'die-cut';
  return (
    <Stack gap="md">
      <TextInput
        label="Name"
        value={values.name}
        maxLength={60}
        disabled={geometryLocked}
        error={errors.name}
        onChange={(event) => {
          set('name', event.currentTarget.value);
        }}
      />
      <Stack gap={4}>
        <Text size="sm" fw={500}>
          Kind
        </Text>
        <SegmentedControl
          aria-label="Kind"
          disabled={geometryLocked}
          value={values.kind}
          data={[
            { value: 'die-cut', label: 'Sticker roll' },
            { value: 'continuous', label: 'Continuous' },
          ]}
          onChange={(value) => {
            set('kind', value);
          }}
        />
        <Text size="xs" c={SURFACES.muted}>
          {dieCut
            ? 'Pre-cut stickers on a backing strip.'
            : 'A plain roll. The height is the default label length.'}
        </Text>
      </Stack>
      <NumberInput
        label="Width (mm)"
        value={values.widthMm}
        min={5}
        max={80}
        decimalScale={1}
        disabled={geometryLocked}
        error={errors.widthMm}
        onChange={(value) => {
          set('widthMm', value);
        }}
      />
      <NumberInput
        label={dieCut ? 'Height (mm)' : 'Default length (mm)'}
        value={values.heightMm}
        min={5}
        max={500}
        decimalScale={1}
        disabled={geometryLocked}
        error={errors.heightMm}
        onChange={(value) => {
          set('heightMm', value);
        }}
      />
      <NumberInput
        label={dieCut ? 'Gap between stickers (mm)' : 'Space between copies (mm)'}
        value={values.gapMm}
        min={0}
        max={30}
        decimalScale={1}
        disabled={geometryLocked}
        error={errors.gapMm}
        onChange={(value) => {
          set('gapMm', value);
        }}
      />
      {dieCut && (
        <Select
          label="Shape"
          allowDeselect={false}
          disabled={geometryLocked}
          value={values.shape}
          data={LABEL_SHAPES.map((shape) => ({ value: shape, label: SHAPE_LABELS[shape] }))}
          onChange={(value) => {
            const shape = LABEL_SHAPES.find((candidate) => candidate === value);
            if (shape !== undefined) set('shape', shape);
          }}
        />
      )}
      {dieCut && values.shape === 'rounded' && (
        <NumberInput
          label="Corner radius (mm)"
          value={values.cornerRadiusMm}
          min={0}
          max={40}
          decimalScale={1}
          disabled={geometryLocked}
          error={errors.cornerRadiusMm}
          onChange={(value) => {
            set('cornerRadiusMm', value);
          }}
        />
      )}
    </Stack>
  );
}
