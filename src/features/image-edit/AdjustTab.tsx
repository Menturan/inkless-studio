import { Slider, Stack, Switch, Text } from '@mantine/core';
import type { ImageEdits } from './applyEdits';
import { DARK } from './darkTheme';
import { gammaToSlider, sliderToGamma } from './gammaScale';

type Adjustments = ImageEdits['adjustments'];

function signed(value: number): string {
  const rounded = Math.round(value * 100);
  return `${rounded > 0 ? '+' : ''}${String(rounded)}`;
}

function AdjustSlider({
  label,
  display,
  value,
  min,
  max,
  step,
  onChange,
}: {
  label: string;
  display: string;
  value: number;
  min: number;
  max: number;
  step: number;
  onChange: (value: number) => void;
}) {
  return (
    <Stack gap={8}>
      <div
        style={{ display: 'flex', justifyContent: 'space-between', fontSize: 13, fontWeight: 500 }}
      >
        <span id={`adjust-${label}`}>{label}</span>
        <Text component="span" ff="monospace" fz={13} c={DARK.tabText}>
          {display}
        </Text>
      </div>
      <Slider
        aria-labelledby={`adjust-${label}`}
        color={DARK.active}
        size={4}
        thumbSize={22}
        label={null}
        min={min}
        max={max}
        step={step}
        value={value}
        onChange={onChange}
        styles={{
          track: { '--slider-track-bg': DARK.track },
          thumb: { background: DARK.active, borderColor: DARK.active },
        }}
      />
    </Stack>
  );
}

export function AdjustTab({
  adjustments,
  onChange,
}: {
  adjustments: Adjustments;
  onChange: (adjustments: Adjustments) => void;
}) {
  return (
    <Stack gap={14} p="8px 20px 20px">
      <AdjustSlider
        label="Brightness"
        display={signed(adjustments.brightness)}
        value={adjustments.brightness}
        min={-1}
        max={1}
        step={0.01}
        onChange={(brightness) => {
          onChange({ ...adjustments, brightness });
        }}
      />
      <AdjustSlider
        label="Contrast"
        display={signed(adjustments.contrast)}
        value={adjustments.contrast}
        min={-1}
        max={1}
        step={0.01}
        onChange={(contrast) => {
          onChange({ ...adjustments, contrast });
        }}
      />
      <AdjustSlider
        label="Gamma"
        display={adjustments.gamma.toFixed(2)}
        value={gammaToSlider(adjustments.gamma)}
        min={-1}
        max={1}
        step={0.01}
        onChange={(position) => {
          onChange({ ...adjustments, gamma: sliderToGamma(position) });
        }}
      />
      <AdjustSlider
        label="Sharpen"
        display={`${String(Math.round(adjustments.sharpen * 100))}%`}
        value={adjustments.sharpen}
        min={0}
        max={1}
        step={0.01}
        onChange={(sharpen) => {
          onChange({ ...adjustments, sharpen });
        }}
      />
      <Switch
        label="Invert"
        color="gray"
        checked={adjustments.invert}
        onChange={(event) => {
          onChange({ ...adjustments, invert: event.currentTarget.checked });
        }}
        styles={{ label: { color: DARK.active } }}
      />
    </Stack>
  );
}
