import { Button, Center, Stack, Text, Title } from '@mantine/core';
import { useEffect } from 'react';
import { useRouteError } from 'react-router';
import { reloadPage } from '../../lib/reloadPage';

/** Shown when a screen fails to render: the error is logged, never shown. */
export function AppErrorScreen() {
  const error = useRouteError();
  useEffect(() => {
    console.error(error);
  }, [error]);
  return (
    <Center h="100dvh" p="lg">
      <Stack align="center" gap="sm" maw={420} ta="center">
        <Title order={2}>Something went wrong</Title>
        <Text>Reload the app to carry on. Your designs are saved on this device.</Text>
        <Button size="md" onClick={reloadPage}>
          Reload
        </Button>
      </Stack>
    </Center>
  );
}
