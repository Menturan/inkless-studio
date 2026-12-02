import { Box, Button, Drawer, Group, Modal, Stack, Text } from '@mantine/core';
import { useClipboard, useMediaQuery } from '@mantine/hooks';
import { useEffect, type ReactNode } from 'react';
import { SURFACES } from '../../theme';
import { showError } from '../notify';
import { appAddress, displayAddress } from './appAddress';

const DESKTOP_SHEET_QUERY = '(min-width: 48em)';
const APP_STORE_URL = 'https://apps.apple.com/app/bluefy-web-ble-browser/id1492822055';
const MONO = 'IBM Plex Mono, ui-monospace, monospace';

export type PrintHelpKind = 'ios' | 'other-browser';

interface PrintHelpSheetProps {
  opened: boolean;
  onClose: () => void;
  kind: PrintHelpKind;
}

interface Content {
  title: string;
  intro: string;
  steps: { title: string; hint?: string; address?: boolean }[];
  tip: string;
}

const CONTENT: Record<PrintHelpKind, Content> = {
  ios: {
    title: 'Print from your iPhone',
    intro:
      "Apple doesn't let Safari or other iPhone browsers use Bluetooth printers. The Bluefy browser can.",
    steps: [
      { title: 'Get Bluefy from the App Store', hint: 'Search for "Bluefy – Web BLE Browser".' },
      { title: 'Open this address in Bluefy', address: true },
      {
        title: 'Turn on the printer and tap Print',
        hint: 'Pick your printer in the list, for example MXW01, GB02 or MX10.',
      },
    ],
    tip: "Designs you made in Safari stay in Safari. Export them from the design's menu and open the file in Bluefy, or start them in Bluefy.",
  },
  'other-browser': {
    title: 'Print from Chrome or Edge',
    intro:
      "This browser can't use Bluetooth printers. Chrome and Edge can, on Android and on computers.",
    steps: [
      { title: 'Open Chrome or Edge' },
      { title: 'Open this address', address: true },
      {
        title: 'Turn on the printer and tap Print',
        hint: 'Pick your printer in the list, for example MXW01, GB02 or MX10.',
      },
    ],
    tip: "Designs you made here stay in this browser. Export them from the design's menu and open the file there, or start them there.",
  },
};

/** Steps for printing from a browser without Bluetooth. Bottom sheet on phones, dialog on larger screens. */
export function PrintHelpSheet({ opened, onClose, kind }: PrintHelpSheetProps) {
  const desktop = useMediaQuery(DESKTOP_SHEET_QUERY);
  const content = CONTENT[kind];
  const body = <SheetBody kind={kind} content={content} />;
  if (desktop) {
    return (
      <Modal opened={opened} onClose={onClose} title={content.title} centered>
        {body}
      </Modal>
    );
  }
  return (
    <Drawer
      opened={opened}
      onClose={onClose}
      position="bottom"
      size="auto"
      title={content.title}
      radius="22px 22px 0 0"
      // A bottom sheet as tall as its content, not the whole screen.
      styles={{ content: { height: 'auto', flex: 'none', width: '100%' } }}
    >
      {body}
    </Drawer>
  );
}

function SheetBody({ kind, content }: { kind: PrintHelpKind; content: Content }) {
  return (
    <Stack gap={14}>
      <Text size="sm" c="ink.8">
        {content.intro}
      </Text>
      <Stack component="ol" gap={12} m={0} p={0} style={{ listStyle: 'none' }}>
        {content.steps.map((step, index) => (
          <Step key={step.title} number={index + 1} title={step.title} hint={step.hint}>
            {step.address === true && <AddressBox />}
          </Step>
        ))}
      </Stack>
      <Box
        fz={12.5}
        p="10px 12px"
        c="ink.8"
        style={{ background: SURFACES.workspace, borderRadius: 12, lineHeight: 1.45 }}
      >
        {content.tip}
      </Box>
      {kind === 'ios' && (
        <Button
          component="a"
          href={APP_STORE_URL}
          target="_blank"
          rel="noopener noreferrer"
          size="md"
          fullWidth
          mih={44}
        >
          Open the App Store
        </Button>
      )}
    </Stack>
  );
}

function Step({
  number,
  title,
  hint,
  children,
}: {
  number: number;
  title: string;
  hint?: string;
  children?: ReactNode;
}) {
  return (
    <Group component="li" gap={10} align="flex-start" wrap="nowrap">
      <Box
        w={28}
        h={28}
        c="white"
        fz={12}
        fw={600}
        aria-hidden
        style={{
          flexShrink: 0,
          borderRadius: 14,
          background: 'var(--mantine-color-black)',
          display: 'grid',
          placeItems: 'center',
          fontFamily: MONO,
        }}
      >
        {number}
      </Box>
      <Box style={{ flex: 1, minWidth: 0 }}>
        <Text fw={700} fz={13.5} lh={1.4}>
          {title}
        </Text>
        {hint !== undefined && (
          <Text fz={12} c={SURFACES.muted}>
            {hint}
          </Text>
        )}
        {children}
      </Box>
    </Group>
  );
}

function AddressBox() {
  const address = appAddress(import.meta.env.BASE_URL, window.location.origin);
  const clipboard = useClipboard({ timeout: 1800 });
  const { error } = clipboard;
  useEffect(() => {
    if (error !== null) showError("The address couldn't be copied. Select it and copy it by hand.");
  }, [error]);

  return (
    <Group
      gap={8}
      mt={6}
      wrap="nowrap"
      p="4px 4px 4px 10px"
      style={{ border: `1px solid ${SURFACES.line}`, borderRadius: 10 }}
    >
      <Text
        fz={11.5}
        truncate
        style={{ flex: 1, minWidth: 0, fontFamily: MONO, userSelect: 'all' }}
      >
        {displayAddress(address)}
      </Text>
      <Button
        variant="default"
        color="ink"
        size="compact-sm"
        mih={34}
        radius={8}
        bg={SURFACES.workspace}
        onClick={() => {
          clipboard.copy(address);
        }}
      >
        {clipboard.copied ? 'Copied' : 'Copy'}
      </Button>
    </Group>
  );
}
