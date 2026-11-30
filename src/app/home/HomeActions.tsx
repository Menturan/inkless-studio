import { Button, Group } from '@mantine/core';
import { fileOpen } from 'browser-fs-access';
import { IconDownload, IconPhoto } from '@tabler/icons-react';
import { useState } from 'react';
import { useNavigate } from 'react-router';
import { importProjectBundle, openBundleFile } from '../../storage';
import { createStripFromImages } from '../designs/stripFromImages';
import { friendlyError, isUserCancel } from '../errors/friendlyError';
import { showError } from '../notify';
import { editPath } from '../routes';

/** Import a `.inkless` file, or start a strip from a photo. */
export function HomeActions() {
  const navigate = useNavigate();
  const [busy, setBusy] = useState(false);

  const run = async (action: () => Promise<{ id: string }>) => {
    setBusy(true);
    try {
      const created = await action();
      await navigate(editPath(created.id));
    } catch (error) {
      if (!isUserCancel(error)) showError(friendlyError(error));
    } finally {
      setBusy(false);
    }
  };

  return (
    <Group gap={10} grow>
      <Button
        variant="default"
        size="sm"
        h={48}
        px={8}
        disabled={busy}
        leftSection={<IconDownload size={18} />}
        onClick={() => void run(async () => importProjectBundle(await openBundleFile()))}
      >
        Import .inkless
      </Button>
      <Button
        variant="default"
        size="sm"
        h={48}
        px={8}
        disabled={busy}
        leftSection={<IconPhoto size={18} />}
        onClick={() =>
          void run(async () => {
            const photo = await fileOpen({ description: 'Photo', mimeTypes: ['image/*'] });
            return createStripFromImages([photo], 'Photo');
          })
        }
      >
        From photo
      </Button>
    </Group>
  );
}
