import { Button, Stack, Text } from '@mantine/core';
import { useState } from 'react';
import { deleteUnusedImages } from '../../storage';
import { SURFACES } from '../../theme';
import { friendlyError } from '../errors/friendlyError';
import { showError, showSuccess } from '../notify';
import { SettingsSection } from './SettingsSection';
import { usePersistedStorage } from './usePersistedStorage';

function removedMessage(count: number): string {
  if (count === 0) return 'No unused images to remove.';
  return count === 1 ? 'Removed 1 unused image.' : `Removed ${String(count)} unused images.`;
}

/** Storage section: is the data protected, and clean-up of images no design uses. */
export function StorageSettings() {
  const { persisted, request } = usePersistedStorage();
  const [cleaning, setCleaning] = useState(false);

  const cleanUp = async () => {
    setCleaning(true);
    try {
      showSuccess(removedMessage(await deleteUnusedImages()));
    } catch (error) {
      showError(friendlyError(error));
    } finally {
      setCleaning(false);
    }
  };

  return (
    <SettingsSection title="Storage">
      <Stack gap={4}>
        <Text size="sm" fw={600}>
          {persisted === true ? 'Your data is protected' : 'Your data is not protected yet'}
        </Text>
        <Text size="sm" c={SURFACES.muted}>
          {persisted === true
            ? 'The browser will not clear your designs when space runs low.'
            : 'Designs live only on this device, and the browser may clear them when space runs low. Export designs you want to keep.'}
        </Text>
      </Stack>
      <div>
        {persisted !== true && (
          <Button variant="default" mr="sm" onClick={() => void request()}>
            Keep my data
          </Button>
        )}
        <Button variant="default" loading={cleaning} onClick={() => void cleanUp()}>
          Clean up unused images
        </Button>
      </div>
    </SettingsSection>
  );
}
