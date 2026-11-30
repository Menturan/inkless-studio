import { ActionIcon, Menu } from '@mantine/core';
import { useDisclosure } from '@mantine/hooks';
import { IconCopy, IconDots, IconDownload, IconPencil, IconTrash } from '@tabler/icons-react';
import { useState } from 'react';
import {
  deleteProject,
  duplicateProject,
  exportProjectBundle,
  renameProject,
  saveBundleToFile,
} from '../../storage';
import { friendlyError, isUserCancel } from '../errors/friendlyError';
import { showError, showSuccess } from '../notify';
import { ConfirmModal } from '../ui/ConfirmModal';
import { RenameModal } from './RenameModal';

interface ProjectMenuProps {
  projectId: string;
  name: string;
}

/** The "…" menu of a design: rename, duplicate, export and delete. */
export function ProjectMenu({ projectId, name }: ProjectMenuProps) {
  const [renaming, rename] = useDisclosure(false);
  const [deleting, confirmDelete] = useDisclosure(false);
  const [busy, setBusy] = useState(false);

  const run = async (action: () => Promise<void>) => {
    try {
      await action();
    } catch (error) {
      if (!isUserCancel(error)) showError(friendlyError(error));
    }
  };

  return (
    <>
      <Menu position="bottom-end" withinPortal>
        <Menu.Target>
          <ActionIcon
            variant="subtle"
            color="ink.9"
            size={44}
            radius={12}
            aria-label={`Options for ${name}`}
          >
            <IconDots size={20} />
          </ActionIcon>
        </Menu.Target>
        <Menu.Dropdown>
          <Menu.Item leftSection={<IconPencil size={16} />} onClick={rename.open}>
            Rename
          </Menu.Item>
          <Menu.Item
            leftSection={<IconCopy size={16} />}
            onClick={() =>
              void run(async () => {
                await duplicateProject(projectId);
              })
            }
          >
            Duplicate
          </Menu.Item>
          <Menu.Item
            leftSection={<IconDownload size={16} />}
            onClick={() =>
              void run(async () => {
                await saveBundleToFile(await exportProjectBundle(projectId), name);
                showSuccess('Design exported.');
              })
            }
          >
            Export (.inkless)
          </Menu.Item>
          <Menu.Divider />
          <Menu.Item color="red" leftSection={<IconTrash size={16} />} onClick={confirmDelete.open}>
            Delete
          </Menu.Item>
        </Menu.Dropdown>
      </Menu>
      <RenameModal
        key={String(renaming)}
        opened={renaming}
        currentName={name}
        onClose={rename.close}
        onRename={(next) =>
          run(async () => {
            await renameProject(projectId, next);
            rename.close();
          })
        }
      />
      <ConfirmModal
        opened={deleting}
        title="Delete this design?"
        message={`"${name}" will be deleted. This can't be undone.`}
        confirmLabel="Delete"
        loading={busy}
        onCancel={confirmDelete.close}
        onConfirm={() => {
          setBusy(true);
          void run(async () => {
            await deleteProject(projectId);
            confirmDelete.close();
          }).finally(() => {
            setBusy(false);
          });
        }}
      />
    </>
  );
}
