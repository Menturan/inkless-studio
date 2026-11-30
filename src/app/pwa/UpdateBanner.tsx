import { Button, Group, Paper, Stack, Text } from '@mantine/core';
import { IconRefresh } from '@tabler/icons-react';
import { SURFACES } from '../../theme';
import { useAppUpdate } from '../../lib/useAppUpdate';

/** Shown while a new version of the app waits to take over. */
export function UpdateBanner() {
  const { visible, apply, dismiss } = useAppUpdate();
  if (!visible) {
    return null;
  }
  return (
    <Paper role="status" p="md" radius="lg" withBorder style={{ borderColor: SURFACES.line }}>
      <Stack gap="xs">
        <Group gap="xs" wrap="nowrap">
          <IconRefresh size={20} aria-hidden />
          <Text fw={600}>New version</Text>
        </Group>
        <Text size="sm">A new version of Inkless Studio is available.</Text>
        <Group justify="flex-end" gap={4}>
          <Button variant="subtle" size="compact-md" onClick={dismiss}>
            Later
          </Button>
          <Button size="compact-md" onClick={apply}>
            Reload
          </Button>
        </Group>
      </Stack>
    </Paper>
  );
}
