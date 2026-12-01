import { Button, Group, Stack, Text } from '@mantine/core';
import { useState } from 'react';
import { ScreenMatchSheet } from '../../features/screen/ScreenMatchSheet';
import { updateSettings, useSettings } from '../../storage';
import { friendlyError } from '../errors/friendlyError';
import { showError } from '../notify';
import { SettingsSection } from './SettingsSection';

/** Screen section: whether this device is matched for actual size (1:1), and matching it. */
export function ScreenSettings() {
  const settings = useSettings();
  const [open, setOpen] = useState(false);
  const pxPerMm = settings?.screenPxPerMm ?? null;
  return (
    <SettingsSection title="Screen">
      <Group justify="space-between" wrap="nowrap" align="center">
        <Stack gap={2}>
          <Text fz="sm" fw={500}>
            Actual size
          </Text>
          <Text fz="xs" c="dimmed">
            {pxPerMm === null
              ? 'Not matched on this device yet. Match it to see designs at their real size (1:1).'
              : `Matched on this device · ${pxPerMm.toFixed(2)} px per mm`}
          </Text>
        </Stack>
        <Button
          variant="default"
          disabled={settings === undefined}
          onClick={() => {
            setOpen(true);
          }}
          style={{ flexShrink: 0 }}
        >
          {pxPerMm === null ? 'Match screen' : 'Match again'}
        </Button>
      </Group>
      <ScreenMatchSheet
        opened={open}
        pxPerMm={pxPerMm}
        saveLabel="Save"
        onClose={() => {
          setOpen(false);
        }}
        onSave={(next) => {
          setOpen(false);
          updateSettings({ screenPxPerMm: next }).catch((error: unknown) => {
            showError(friendlyError(error));
          });
        }}
      />
    </SettingsSection>
  );
}
