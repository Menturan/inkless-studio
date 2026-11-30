import { Button, Group, Modal, TextInput } from '@mantine/core';
import { useState } from 'react';

const MAX_NAME_LENGTH = 100;

interface RenameModalProps {
  opened: boolean;
  currentName: string;
  onClose: () => void;
  onRename: (name: string) => Promise<void>;
}

/** Asks for a new name for a design. */
export function RenameModal({ opened, currentName, onClose, onRename }: RenameModalProps) {
  const [name, setName] = useState(currentName);
  const [saving, setSaving] = useState(false);
  const trimmed = name.trim();
  const valid = trimmed.length > 0 && trimmed.length <= MAX_NAME_LENGTH;

  const save = async () => {
    setSaving(true);
    try {
      await onRename(trimmed);
    } finally {
      setSaving(false);
    }
  };

  return (
    <Modal opened={opened} onClose={onClose} title="Rename design" centered>
      <form
        onSubmit={(event) => {
          event.preventDefault();
          if (valid) void save();
        }}
      >
        <TextInput
          label="Name"
          data-autofocus
          maxLength={MAX_NAME_LENGTH}
          value={name}
          onChange={(event) => {
            setName(event.currentTarget.value);
          }}
        />
        <Group justify="flex-end" mt="lg">
          <Button variant="default" onClick={onClose}>
            Cancel
          </Button>
          <Button type="submit" disabled={!valid} loading={saving}>
            Save
          </Button>
        </Group>
      </form>
    </Modal>
  );
}
