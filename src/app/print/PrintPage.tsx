import { Alert, Box, Loader, Text } from '@mantine/core';
import { useState } from 'react';
import { Link, useParams } from 'react-router';
import type { InklessDocument } from '../../document/schema';
import { useProject } from '../../storage';
import { friendlyError } from '../errors/friendlyError';
import { showError } from '../notify';
import { editPath, ROUTES } from '../routes';
import { PrintScreen } from './PrintScreen';
import { savePrintSettings } from './savePrintSettings';

/** `/print/:id`: preview of the job on the roll, print settings, and the Print button. */
export function PrintPage() {
  const { id = '' } = useParams();
  const loaded = useProject(id);
  // The design is read once: saving print settings must not re-render the page.
  const [snapshot, setSnapshot] = useState<InklessDocument | null>(null);
  if (snapshot === null && loaded) setSnapshot(loaded);

  if (loaded === null && snapshot === null) {
    return (
      <Alert m="md" color="gray" title="Design not found">
        This design doesn&apos;t exist any more.{' '}
        <Text component={Link} to={ROUTES.home} c="cobalt.6">
          Back to Home
        </Text>
      </Alert>
    );
  }
  if (snapshot === null) {
    return (
      <Box p="xl" ta="center">
        <Loader color="ink.9" />
      </Box>
    );
  }
  return (
    <PrintScreen
      design={snapshot}
      backTo={editPath(snapshot.id)}
      backLabel="Back to the editor"
      initialPrintSettings={snapshot.printSettings}
      onRemember={(patch) => {
        savePrintSettings(snapshot.id, patch).catch((error: unknown) => {
          showError(friendlyError(error));
        });
      }}
    />
  );
}
