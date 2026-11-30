import { ActionIcon, Button, Group, Text, TextInput, UnstyledButton } from '@mantine/core';
import {
  IconArrowBackUp,
  IconArrowForwardUp,
  IconChevronDown,
  IconChevronLeft,
  IconPrinter,
} from '@tabler/icons-react';
import { useState, type ReactNode } from 'react';
import { SURFACES } from '../../theme';
import { useMediaProfileList } from '../hooks/useActiveCalibration';
import { useEditor, useEditorStoreApi, useHistoryAvailability } from '../state/useEditor';
import { formatSize, formatSummary, saveStatusText } from './formatSummary';

interface EditorHeaderProps {
  desktop: boolean;
  onBack: () => void;
  onPrint: () => void;
  /** Opens the page settings (size, length, roll). */
  onPageSettings: () => void;
  /** Shown between the title and the undo buttons on desktop (the view toggle). */
  center?: ReactNode;
}

export function EditorHeader({
  desktop,
  onBack,
  onPrint,
  onPageSettings,
  center,
}: EditorHeaderProps) {
  const store = useEditorStoreApi();
  const name = useEditor((state) => state.content.name);
  const format = useEditor((state) => state.content.format);
  const status = useEditor((state) => state.saveStatus);
  const profiles = useMediaProfileList();
  const { canUndo, canRedo } = useHistoryAvailability();
  const summary = formatSummary(format, profiles);
  const [renaming, setRenaming] = useState<string | null>(null);

  const commitRename = () => {
    if (renaming !== null && renaming.trim() !== '') store.getState().rename(renaming.trim());
    setRenaming(null);
  };

  return (
    <Group
      component="header"
      gap={4}
      wrap="nowrap"
      px={10}
      style={{
        flexShrink: 0,
        minHeight: desktop ? 60 : 68,
        paddingTop: desktop ? 0 : 'calc(8px + env(safe-area-inset-top, 0px))',
        paddingBottom: desktop ? 0 : 8,
        background: SURFACES.paper,
        borderBottom: `1px solid ${SURFACES.line}`,
      }}
    >
      <ActionIcon variant="subtle" color="ink" size={44} aria-label="Back" onClick={onBack}>
        <IconChevronLeft size={22} />
      </ActionIcon>
      <div style={{ display: 'flex', flexDirection: 'column', flexGrow: 1, minWidth: 0 }}>
        {renaming === null ? (
          <Text
            component="button"
            type="button"
            aria-label="Rename design"
            fw={600}
            fz={15}
            truncate="end"
            ta="left"
            onClick={() => {
              setRenaming(name);
            }}
            style={{
              border: 0,
              background: 'transparent',
              padding: 0,
              cursor: 'pointer',
              color: 'inherit',
              minHeight: 24,
            }}
          >
            {name}
          </Text>
        ) : (
          <TextInput
            autoFocus
            aria-label="Design name"
            size="xs"
            maxLength={100}
            value={renaming}
            onChange={(event) => {
              setRenaming(event.currentTarget.value);
            }}
            onBlur={commitRename}
            onKeyDown={(event) => {
              if (event.key === 'Enter') commitRename();
              if (event.key === 'Escape') setRenaming(null);
            }}
          />
        )}
        <Group gap={8} wrap="nowrap" mt={3} style={{ minWidth: 0 }}>
          <UnstyledButton
            aria-label={`Page settings: ${summary}`}
            onClick={onPageSettings}
            style={{
              minHeight: 30,
              minWidth: 0,
              padding: '0 6px 0 10px',
              display: 'flex',
              alignItems: 'center',
              gap: 4,
              background: '#EEF1FD',
              border: `1.5px solid ${SURFACES.selection}`,
              borderRadius: 8,
              color: '#1F37B0',
              fontFamily: 'var(--mantine-font-family-monospace)',
              fontSize: 12,
              fontWeight: 500,
              flexShrink: 0,
            }}
          >
            <span style={{ whiteSpace: 'nowrap' }}>{desktop ? summary : formatSize(format)}</span>
            <IconChevronDown size={14} stroke={2.2} aria-hidden style={{ flexShrink: 0 }} />
          </UnstyledButton>
          <Text
            ff="monospace"
            fz={11}
            c={status === 'error' ? 'red.8' : SURFACES.muted}
            truncate="end"
            aria-live="polite"
          >
            {saveStatusText(status)}
          </Text>
        </Group>
      </div>
      {center}
      <ActionIcon
        variant="subtle"
        color="ink"
        size={44}
        w={40}
        h={44}
        aria-label="Undo"
        disabled={!canUndo}
        onClick={() => {
          store.getState().undo();
        }}
      >
        <IconArrowBackUp size={20} />
      </ActionIcon>
      <ActionIcon
        variant="subtle"
        color="ink"
        size={44}
        w={40}
        h={44}
        aria-label="Redo"
        disabled={!canRedo}
        onClick={() => {
          store.getState().redo();
        }}
      >
        <IconArrowForwardUp size={20} />
      </ActionIcon>
      <Button
        size="md"
        style={{ flexShrink: 0 }}
        leftSection={<IconPrinter size={16} />}
        onClick={onPrint}
      >
        Print
      </Button>
    </Group>
  );
}
