import {
  Button,
  FileButton,
  Group,
  Select,
  SimpleGrid,
  Stack,
  Text,
  UnstyledButton,
} from '@mantine/core';
import { notifications } from '@mantine/notifications';
import { IconPhotoPlus, IconTrash } from '@tabler/icons-react';
import type { QrStyle } from '../../../document/schema';
import { QR_STYLE_PRESETS } from '../../../features/qr/defaults';
import { putImage } from '../../../storage';
import { SURFACES } from '../../../theme';
import { describeImageError } from '../imageErrors';
import { SectionLabel } from './fields';
import { QrDotIcon } from './QrDotIcon';

const DOT_TYPES: { value: QrStyle['dotType']; label: string }[] = [
  { value: 'square', label: 'Square dots' },
  { value: 'dots', label: 'Round dots' },
  { value: 'rounded', label: 'Rounded' },
  { value: 'classy', label: 'Classy' },
  { value: 'extra-rounded', label: 'Extra rounded' },
  { value: 'classy-rounded', label: 'Classy rounded' },
];

const CORNERS = [
  { value: 'square', label: 'Square' },
  { value: 'dot', label: 'Round' },
  { value: 'extra-rounded', label: 'Rounded' },
];

const CENTRES = [
  { value: 'square', label: 'Square' },
  { value: 'dot', label: 'Dot' },
];

const ERROR_CORRECTION = [
  { value: 'L', label: 'Low (7 %)' },
  { value: 'M', label: 'Medium (15 %)' },
  { value: 'Q', label: 'Quartile (25 %)' },
  { value: 'H', label: 'High (30 %)' },
];

export function QrStyleFields({
  style,
  onChange,
}: {
  style: QrStyle;
  onChange: (style: QrStyle) => void;
}) {
  const addLogo = async (file: File | null) => {
    if (file === null) return;
    try {
      const info = await putImage(file);
      onChange({ ...style, logoAssetId: info.id });
    } catch (error) {
      console.error(error);
      notifications.show({
        color: 'red',
        title: 'Logo not added',
        message: describeImageError(error),
      });
    }
  };
  return (
    <Stack gap="md">
      <Stack gap={8}>
        <SectionLabel>Style</SectionLabel>
        <Group gap={6}>
          {QR_STYLE_PRESETS.map((preset) => (
            <Button
              key={preset.id}
              size="compact-md"
              variant="default"
              onClick={() => {
                onChange({ ...preset.style, logoAssetId: style.logoAssetId });
              }}
            >
              {preset.label}
            </Button>
          ))}
        </Group>
      </Stack>
      <Stack gap={8}>
        <SectionLabel>Dots</SectionLabel>
        <SimpleGrid cols={6} spacing={6}>
          {DOT_TYPES.map(({ value, label }) => {
            const active = style.dotType === value;
            return (
              <UnstyledButton
                key={value}
                aria-label={label}
                aria-pressed={active}
                onClick={() => {
                  onChange({ ...style, dotType: value });
                }}
                style={{
                  height: 44,
                  display: 'grid',
                  placeItems: 'center',
                  borderRadius: 10,
                  background: SURFACES.card,
                  border: active ? '2px solid #141414' : `1px solid ${SURFACES.line}`,
                }}
              >
                <QrDotIcon type={value} />
              </UnstyledButton>
            );
          })}
        </SimpleGrid>
      </Stack>
      <Group gap="xs" grow>
        <Select
          label="Corners"
          allowDeselect={false}
          data={CORNERS}
          value={style.cornerSquareType}
          onChange={(value) => {
            const cornerSquareType =
              value === 'dot' || value === 'extra-rounded' ? value : 'square';
            onChange({ ...style, cornerSquareType });
          }}
        />
        <Select
          label="Centre"
          allowDeselect={false}
          data={CENTRES}
          value={style.cornerDotType}
          onChange={(value) => {
            onChange({ ...style, cornerDotType: value === 'dot' ? 'dot' : 'square' });
          }}
        />
      </Group>
      <Select
        label="Error correction"
        allowDeselect={false}
        data={ERROR_CORRECTION}
        disabled={style.logoAssetId !== null}
        description={style.logoAssetId !== null ? 'A logo needs High.' : undefined}
        value={style.logoAssetId !== null ? 'H' : style.errorCorrection}
        onChange={(value) => {
          const errorCorrection = value === 'L' || value === 'Q' || value === 'H' ? value : 'M';
          onChange({ ...style, errorCorrection });
        }}
      />
      <Group
        gap={12}
        wrap="nowrap"
        p={10}
        style={{ border: `1px dashed #C9C5BC`, borderRadius: 12 }}
      >
        <FileButton
          accept="image/*"
          onChange={(file) => {
            void addLogo(file);
          }}
        >
          {(props) => (
            <Button
              {...props}
              variant="default"
              size="md"
              leftSection={<IconPhotoPlus size={18} />}
            >
              {style.logoAssetId === null ? 'Add logo' : 'Change logo'}
            </Button>
          )}
        </FileButton>
        <Text fz={12} c={SURFACES.muted} style={{ flex: 1 }}>
          Logo in the middle. Raises error correction to H.
        </Text>
        {style.logoAssetId !== null && (
          <Button
            variant="subtle"
            color="red"
            size="md"
            aria-label="Remove logo"
            onClick={() => {
              onChange({ ...style, logoAssetId: null });
            }}
          >
            <IconTrash size={18} />
          </Button>
        )}
      </Group>
    </Stack>
  );
}
