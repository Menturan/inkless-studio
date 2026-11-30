import { Modal, Stack, Text, UnstyledButton } from '@mantine/core';
import { IconCheck } from '@tabler/icons-react';
import type { MediaProfile } from '../../media/types';
import { SURFACES } from '../../theme';
import { describeRoll } from './describeRoll';

interface RollPickerProps {
  opened: boolean;
  onClose: () => void;
  title: string;
  rolls: readonly MediaProfile[];
  selectedId?: string | null;
  onPick: (roll: MediaProfile) => void;
}

/** A sheet listing every paper roll; tapping one picks it. */
export function RollPicker({ opened, onClose, title, rolls, selectedId, onPick }: RollPickerProps) {
  return (
    <Modal opened={opened} onClose={onClose} title={title} centered>
      <Stack gap="xs">
        {rolls.map((roll) => {
          const selected = roll.id === selectedId;
          return (
            <UnstyledButton
              key={roll.id}
              onClick={() => {
                onPick(roll);
              }}
              aria-pressed={selected}
              style={{
                display: 'flex',
                alignItems: 'center',
                gap: 12,
                minHeight: 56,
                padding: '8px 12px',
                borderRadius: 14,
                background: SURFACES.card,
                border: `${selected ? '2' : '1'}px solid ${selected ? '#141414' : SURFACES.line}`,
              }}
            >
              <Stack gap={0} style={{ flexGrow: 1 }}>
                <Text fw={600} size="sm">
                  {roll.name}
                </Text>
                <Text size="xs" c={SURFACES.muted}>
                  {describeRoll(roll)}
                </Text>
              </Stack>
              {selected && <IconCheck size={18} aria-hidden />}
            </UnstyledButton>
          );
        })}
      </Stack>
    </Modal>
  );
}
