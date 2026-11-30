import { Box, Button, Text } from '@mantine/core';
import { IconAlertTriangle } from '@tabler/icons-react';
import { useDisclosure } from '@mantine/hooks';
import { deleteProject } from '../../storage';
import { friendlyError } from '../errors/friendlyError';
import { showError } from '../notify';
import { ConfirmModal } from '../ui/ConfirmModal';
import { CARD_STYLE } from '../ui/styles';

/** A stored design that could not be read: say so and offer to delete it. */
export function CorruptProjectRow({ projectId }: { projectId: string }) {
  const [confirming, confirm] = useDisclosure(false);
  return (
    <Box style={CARD_STYLE} data-testid="corrupt-project">
      <IconAlertTriangle size={22} aria-hidden />
      <Text size="sm" fw={600} style={{ flexGrow: 1 }}>
        This design can&apos;t be opened
      </Text>
      <Button variant="default" size="compact-md" color="red" onClick={confirm.open}>
        Delete
      </Button>
      <ConfirmModal
        opened={confirming}
        title="Delete this design?"
        message="This design is damaged and will be deleted. This can't be undone."
        confirmLabel="Delete"
        onCancel={confirm.close}
        onConfirm={() => {
          deleteProject(projectId)
            .then(confirm.close)
            .catch((error: unknown) => {
              showError(friendlyError(error));
            });
        }}
      />
    </Box>
  );
}
