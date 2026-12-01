import { Drawer, SegmentedControl } from '@mantine/core';
import { useState } from 'react';
import { EmojiTab } from './EmojiTab';
import { IconsTab } from './IconsTab';
import type { SymbolDrawing } from './types';

interface SymbolPickerProps {
  opened: boolean;
  onClose: () => void;
  /** A bottom sheet on a phone, a panel from the right on desktop. */
  variant: 'sheet' | 'panel';
  onPickIcon: (drawing: SymbolDrawing) => void;
  /** Without it the picker has no Emoji tab (changing the drawing of a symbol). */
  onPickEmoji?: (emoji: string) => void;
}

type Tab = 'icons' | 'emoji';

/** "Add a symbol": icons drawn as lines, or black-and-white emoji. */
export function SymbolPicker({
  opened,
  onClose,
  variant,
  onPickIcon,
  onPickEmoji,
}: SymbolPickerProps) {
  const [tab, setTab] = useState<Tab>('icons');
  const sheet = variant === 'sheet';
  return (
    <Drawer
      opened={opened}
      onClose={onClose}
      position={sheet ? 'bottom' : 'right'}
      size={sheet ? '86%' : 440}
      radius={sheet ? '22px 22px 0 0' : 0}
      title={onPickEmoji ? 'Add a symbol' : 'Change symbol'}
      styles={{
        body: { display: 'flex', flexDirection: 'column', gap: 14, height: 'calc(100% - 60px)' },
      }}
    >
      {onPickEmoji && (
        <SegmentedControl
          fullWidth
          aria-label="Symbol kind"
          data={[
            { value: 'icons', label: 'Icons' },
            { value: 'emoji', label: 'Emoji' },
          ]}
          value={tab}
          onChange={(value) => {
            setTab(value === 'emoji' ? 'emoji' : 'icons');
          }}
        />
      )}
      {tab === 'icons' || !onPickEmoji ? (
        <IconsTab onPick={onPickIcon} />
      ) : (
        <EmojiTab onPick={onPickEmoji} />
      )}
    </Drawer>
  );
}
