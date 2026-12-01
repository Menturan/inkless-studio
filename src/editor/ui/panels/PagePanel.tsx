import { Button, Select, Stack, Text, TextInput } from '@mantine/core';
import { notifications } from '@mantine/notifications';
import { IconRulerMeasure } from '@tabler/icons-react';
import { useState } from 'react';
import { DEFAULT_DOTS_PER_MM, dotsToMm, mmToDots } from '../../../media/geometry';
import { updateSettings } from '../../../storage';
import { SURFACES } from '../../../theme';
import { useMediaProfileList } from '../../hooks/useActiveCalibration';
import { continuousRolls, useStripPaper } from '../../hooks/useStripPaper';
import { pageOf } from '../../state/editorStore';
import { useEditor, useEditorStoreApi } from '../../state/useEditor';
import { useGestureGroup } from '../useGestureGroup';
import { paperEdgeHint } from './paperEdgeHint';
import { NumberField, SectionLabel } from './fields';

/** Margin kept after the last element by "Fit to content", in dots. */
export const FIT_MARGIN_DOTS = 16;
const MIN_LENGTH_DOTS = 8;
const MAX_LENGTH_DOTS = 65_535;

/** The page itself: name, size, length of a strip or banner, and the roll a label is for. */
export function PagePanel({
  measureContent,
}: {
  /** Right and bottom extent of the elements in dots, or `null` when there are none. */
  measureContent: () => { right: number; bottom: number } | null;
}) {
  const store = useEditorStoreApi();
  const content = useEditor((state) => state.content);
  const profiles = useMediaProfileList();
  const stripPaper = useStripPaper();
  const gesture = useGestureGroup();
  const [name, setName] = useState<string | null>(null);
  const page = pageOf(content);
  const { format } = content;
  const profile =
    format.kind === 'label'
      ? profiles.find((candidate) => candidate.id === format.mediaProfileId)
      : undefined;

  const setLength = (dots: number) => {
    if (format.kind === 'label') return;
    const lengthDots = Math.min(MAX_LENGTH_DOTS, Math.max(MIN_LENGTH_DOTS, Math.round(dots)));
    store.getState().setFormat({ kind: format.kind, lengthDots });
  };

  return (
    <Stack gap="md">
      <TextInput
        label="Name"
        maxLength={100}
        value={name ?? content.name}
        onFocus={gesture.onFocus}
        onChange={(event) => {
          setName(event.currentTarget.value);
          if (event.currentTarget.value.trim() !== '') {
            store.getState().rename(event.currentTarget.value);
          }
        }}
        onBlur={() => {
          setName(null);
          gesture.onBlur();
        }}
      />
      <Stack gap={4}>
        <SectionLabel>{format.kind === 'label' ? 'Page size' : 'Print area'}</SectionLabel>
        <Text ff="monospace" fz={13}>
          {`${(page.width / DEFAULT_DOTS_PER_MM).toFixed(1)} × ${(page.height / DEFAULT_DOTS_PER_MM).toFixed(1)} mm (${String(page.width)} × ${String(page.height)} dots)`}
        </Text>
      </Stack>
      {format.kind !== 'label' && (
        <Stack gap={4}>
          <Select
            label="Paper"
            allowDeselect={false}
            value={stripPaper?.id ?? null}
            data={continuousRolls(profiles).map((roll) => ({ value: roll.id, label: roll.name }))}
            onChange={(id) => {
              if (id === null) return;
              updateSettings({ stripMediaProfileId: id }).catch((error: unknown) => {
                console.error(error);
                notifications.show({
                  color: 'red',
                  title: 'Paper not changed',
                  message: 'The paper could not be saved. Try again.',
                });
              });
            }}
          />
          {stripPaper !== undefined && (
            <Text fz={12} c={SURFACES.muted}>
              {paperEdgeHint(stripPaper.widthMm)}
            </Text>
          )}
        </Stack>
      )}
      {format.kind !== 'label' && (
        <Stack gap="xs">
          <NumberField
            label={format.kind === 'strip' ? 'Length (mm)' : 'Length (mm, along the strip)'}
            min={1}
            step={1}
            decimalScale={1}
            value={dotsToMm(format.lengthDots)}
            onCommit={(mm) => {
              setLength(mmToDots(mm));
            }}
          />
          <Button
            variant="default"
            size="md"
            leftSection={<IconRulerMeasure size={18} />}
            onClick={() => {
              const extent = measureContent();
              if (extent === null) return;
              setLength((format.kind === 'strip' ? extent.bottom : extent.right) + FIT_MARGIN_DOTS);
            }}
          >
            Fit to content
          </Button>
        </Stack>
      )}
      {format.kind === 'label' && (
        <Stack gap={4}>
          <SectionLabel>Label roll</SectionLabel>
          <Text fz={13}>{profile?.name ?? 'This roll is no longer in your list'}</Text>
          <Text fz={12} c={SURFACES.muted}>
            {`${String(format.widthMm)} × ${String(format.heightMm)} mm`}
          </Text>
        </Stack>
      )}
    </Stack>
  );
}
