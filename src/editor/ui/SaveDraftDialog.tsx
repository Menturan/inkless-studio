import { Button, Drawer, Group, Modal, Stack, TextInput } from '@mantine/core';
import { useMediaQuery } from '@mantine/hooks';
import { useState, type ReactNode } from 'react';
import { useKeyboardInset } from '../../lib/useKeyboardInset';

const DESKTOP_SHEET_QUERY = '(min-width: 48em)';
const MAX_NAME_LENGTH = 100;
const TITLE = 'Save this design?';

interface SaveDraftDialogProps {
  opened: boolean;
  /** Pre-filled and selected, so typing replaces it. */
  suggestedName: string;
  /** Saving is in progress: the buttons are disabled. */
  busy: boolean;
  /** `name` is trimmed; an empty field gives the suggested name. */
  onSave: (name: string) => void;
  onDiscard: () => void;
  onKeepEditing: () => void;
}

/**
 * Asked the first time a new design is left: keep it under a name, delete it, or go back to it.
 * Bottom sheet on phones, dialog on larger screens.
 */
export function SaveDraftDialog({ opened, onKeepEditing, ...body }: SaveDraftDialogProps) {
  const desktop = useMediaQuery(DESKTOP_SHEET_QUERY);
  const keyboardInset = useKeyboardInset(opened && !desktop);
  const content = <DialogBody {...body} onKeepEditing={onKeepEditing} desktop={desktop} />;
  if (desktop) {
    return (
      <Modal opened={opened} onClose={onKeepEditing} title={TITLE} centered>
        {content}
      </Modal>
    );
  }
  return (
    <Drawer
      opened={opened}
      onClose={onKeepEditing}
      position="bottom"
      size="auto"
      title={TITLE}
      radius="22px 22px 0 0"
      closeButtonProps={{ 'aria-label': 'Keep editing' }}
      // A bottom sheet as tall as its content, not the whole screen, lifted above the keyboard.
      styles={{
        inner: { paddingBottom: keyboardInset },
        content: { height: 'auto', flex: 'none', width: '100%' },
      }}
    >
      {content}
    </Drawer>
  );
}

function DialogBody({
  suggestedName,
  busy,
  desktop,
  onSave,
  onDiscard,
  onKeepEditing,
}: Omit<SaveDraftDialogProps, 'opened'> & { desktop: boolean }) {
  const [name, setName] = useState(suggestedName);
  const save = () => {
    onSave(name.trim() === '' ? suggestedName : name.trim());
  };
  const saveButton = (
    <Button size="md" type="submit" loading={busy}>
      Save
    </Button>
  );
  const discardButton = (
    <Button size="md" variant="default" c="red.8" disabled={busy} onClick={onDiscard}>
      Don&apos;t save
    </Button>
  );
  const keepButton = (
    <Button size="md" variant="subtle" color="ink" disabled={busy} onClick={onKeepEditing}>
      Keep editing
    </Button>
  );
  let buttons: ReactNode;
  if (desktop) {
    buttons = (
      <Group justify="space-between">
        {discardButton}
        <Group gap="xs">
          {keepButton}
          {saveButton}
        </Group>
      </Group>
    );
  } else {
    buttons = (
      <Stack gap="xs">
        {saveButton}
        {discardButton}
        {keepButton}
      </Stack>
    );
  }
  return (
    <form
      onSubmit={(event) => {
        event.preventDefault();
        save();
      }}
    >
      <Stack gap="md">
        <TextInput
          label="Name"
          size="md"
          maxLength={MAX_NAME_LENGTH}
          value={name}
          data-autofocus
          onFocus={(event) => {
            event.currentTarget.select();
          }}
          onChange={(event) => {
            setName(event.currentTarget.value);
          }}
        />
        {buttons}
      </Stack>
    </form>
  );
}
