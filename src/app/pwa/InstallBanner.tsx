import { Button, Group, Paper, Stack, Text } from '@mantine/core';
import { IconDeviceMobile } from '@tabler/icons-react';
import { useState } from 'react';
import { dismissInstallBanner, isInstallBannerDismissed } from '../../lib/installBannerDismissal';
import { useInstallPrompt } from '../../lib/installPrompt';
import { SURFACES } from '../../theme';

const ICON_SIZE = 20;

/** Dismissible hint that the app can be installed (native prompt or manual iOS steps). */
export function InstallBanner() {
  const prompt = useInstallPrompt();
  const [dismissed, setDismissed] = useState(isInstallBannerDismissed);
  const [failed, setFailed] = useState(false);

  if (dismissed || prompt.kind === 'none') return null;

  const notNow = (
    <Button
      variant="subtle"
      onClick={() => {
        dismissInstallBanner();
        setDismissed(true);
      }}
    >
      Not now
    </Button>
  );

  return (
    <Paper p="md" radius="lg" withBorder style={{ borderColor: SURFACES.line }}>
      <Stack gap="xs">
        <Group gap="xs" wrap="nowrap">
          <IconDeviceMobile size={ICON_SIZE} aria-hidden />
          <Text fw={600}>Install Inkless Studio as an app</Text>
        </Group>
        {prompt.kind === 'prompt' ? (
          <>
            <Text size="sm">Open it from your home screen, even without a connection.</Text>
            {failed && (
              <Text size="sm" c="red" role="alert">
                The installation did not start. Try again from the browser menu.
              </Text>
            )}
            <Group justify="space-between">
              <Button
                onClick={() => {
                  prompt.install().catch(() => {
                    setFailed(true);
                  });
                }}
              >
                Install
              </Button>
              {notNow}
            </Group>
          </>
        ) : (
          <>
            <Text size="sm">Tap the share button, then &quot;Add to Home Screen&quot;.</Text>
            <Group justify="flex-end">{notNow}</Group>
          </>
        )}
      </Stack>
    </Paper>
  );
}
