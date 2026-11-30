import { Slider, Stack, Text, UnstyledButton } from '@mantine/core';
import { DITHER_ALGORITHMS, type DitherAlgorithm } from '../../raster/types';
import { BitmapCanvas } from './BitmapCanvas';
import { DARK } from './darkTheme';
import { DITHER_LABELS, usesThreshold } from './ditherLabels';
import type { Thumbnails } from './useDitherThumbnails';

export function DitherTab({
  dither,
  threshold,
  thumbnails,
  onDither,
  onThreshold,
}: {
  dither: DitherAlgorithm;
  threshold: number;
  thumbnails: Thumbnails;
  onDither: (dither: DitherAlgorithm) => void;
  onThreshold: (threshold: number) => void;
}) {
  return (
    <Stack gap={14} p="8px 16px 20px">
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, minmax(0, 1fr))', gap: 8 }}>
        {DITHER_ALGORITHMS.map((algorithm) => {
          const active = algorithm === dither;
          return (
            <UnstyledButton
              key={algorithm}
              aria-pressed={active}
              aria-label={DITHER_LABELS[algorithm]}
              onClick={() => {
                onDither(algorithm);
              }}
              style={{
                display: 'flex',
                flexDirection: 'column',
                gap: 5,
                fontSize: 11,
                color: active ? DARK.active : DARK.tabText,
              }}
            >
              <span
                style={{
                  height: 52,
                  borderRadius: 10,
                  overflow: 'hidden',
                  background: '#FFFFFF',
                  border: `2px solid ${active ? DARK.active : 'transparent'}`,
                  display: 'block',
                }}
              >
                <BitmapCanvas
                  label={`${DITHER_LABELS[algorithm]} preview`}
                  source={thumbnails[algorithm] ?? null}
                  style={{ width: '100%', height: '100%', objectFit: 'cover', display: 'block' }}
                />
              </span>
              {DITHER_LABELS[algorithm]}
            </UnstyledButton>
          );
        })}
      </div>
      {usesThreshold(dither) && (
        <Stack gap={8}>
          <div
            style={{
              display: 'flex',
              justifyContent: 'space-between',
              fontSize: 13,
              fontWeight: 500,
            }}
          >
            <span id="threshold-label">Threshold</span>
            <Text component="span" ff="monospace" fz={13} c={DARK.tabText}>
              {threshold}
            </Text>
          </div>
          <Slider
            aria-labelledby="threshold-label"
            color={DARK.active}
            size={4}
            thumbSize={22}
            label={null}
            min={0}
            max={255}
            step={1}
            value={threshold}
            onChange={onThreshold}
            styles={{
              track: { '--slider-track-bg': DARK.track },
              thumb: { background: DARK.active, borderColor: DARK.active },
            }}
          />
        </Stack>
      )}
    </Stack>
  );
}
