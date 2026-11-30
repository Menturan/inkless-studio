import { Button } from '@mantine/core';
import { IconDownload } from '@tabler/icons-react';
import { useState } from 'react';
import { useNavigate } from 'react-router';
import { importProjectBundle, openBundleFile } from '../../storage';
import { friendlyError, isUserCancel } from '../errors/friendlyError';
import { showError } from '../notify';
import { editPath } from '../routes';

/** Import a `.inkless` file. */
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
    <Button
      variant="default"
      size="sm"
      h={48}
      disabled={busy}
      leftSection={<IconDownload size={18} />}
      onClick={() => void run(async () => importProjectBundle(await openBundleFile()))}
    >
      Import .inkless
    </Button>
  );
}
