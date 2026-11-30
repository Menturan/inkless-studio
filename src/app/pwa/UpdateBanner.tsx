import { Alert, Button, Group } from '@mantine/core';
import { IconRefresh } from '@tabler/icons-react';
import { useAppUpdate } from '../../lib/useAppUpdate';

/** Shown while a new version of the app waits to take over. */
export function UpdateBanner() {
  const { visible, apply, dismiss } = useAppUpdate();
  if (!visible) {
    return null;
  }
  return (
    <Alert role="status" icon={<IconRefresh size={18} />} title="New version">
      A new version of Inkless Studio is available.
      <Group justify="flex-end" gap={4} mt="xs">
        <Button variant="subtle" size="compact-sm" onClick={dismiss}>
          Later
        </Button>
        <Button size="compact-sm" onClick={apply}>
          Reload
        </Button>
      </Group>
    </Alert>
  );
}
