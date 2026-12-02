import { ActionIcon, Anchor, Box, Button, Group, Stack, Text } from '@mantine/core';
import { useMediaQuery } from '@mantine/hooks';
import { IconInfoCircle, IconX } from '@tabler/icons-react';
import { useState } from 'react';
import { useNavigate } from 'react-router';
import { INK } from '../ui/styles';
import { PrintHelpSheet } from '../printer/PrintHelpSheet';
import type { PrintSupport } from '../printer/printSupport';
import { useConnectDialog } from '../printer/useConnectDialog';
import { ROUTES } from '../routes';

const DESKTOP_QUERY = '(min-width: 48em)';
const MONO = 'IBM Plex Mono, ui-monospace, monospace';
const FACTS = ['Free', 'No account', 'Works offline'];

interface WelcomeCardProps {
  support: PrintSupport;
  onClose: () => void;
}

/** First-visit card at the top of Home: what the app is for, and how to print from this browser. */
export function WelcomeCard({ support, onClose }: WelcomeCardProps) {
  const desktop = useMediaQuery(DESKTOP_QUERY);
  const navigate = useNavigate();
  const dialog = useConnectDialog();
  const [helpOpened, setHelpOpened] = useState(false);

  const pickTemplate = () => {
    void navigate(ROUTES.templates);
  };

  return (
    <Box
      component="section"
      aria-labelledby="welcome-title"
      pos="relative"
      p="18px 18px 16px"
      c="ink.0"
      style={{ background: INK, borderRadius: 18, overflow: 'hidden' }}
    >
      <ActionIcon
        variant="subtle"
        color="ink.3"
        size={44}
        radius={12}
        pos="absolute"
        top={4}
        right={4}
        aria-label="Close welcome"
        style={{ zIndex: 1 }}
        onClick={onClose}
      >
        <IconX size={18} />
      </ActionIcon>
      <PaperStrip desktop={desktop} />
      <Stack gap={12} pos="relative">
        <Text
          component="h2"
          id="welcome-title"
          m={0}
          fz={21}
          lh={1.15}
          ff="heading"
          fw={700}
          maw={desktop ? '20ch' : '15ch'}
          style={{ textWrap: 'balance' }}
        >
          Labels and stickers from your pocket printer
        </Text>
        {/* On phones the paper strip sits beside this text: keep clear of it. */}
        <Text fz={13} lh={1.45} c="ink.2" maw={desktop ? '40ch' : undefined} pr={desktop ? 0 : 72}>
          Design here, then print over Bluetooth on an MXW01 or a similar cat printer. Your designs
          stay on this {desktop ? 'computer' : 'phone'}.
        </Text>
        {support === 'bluetooth' ? (
          <Group gap={6}>
            {FACTS.map((fact) => (
              <Box
                key={fact}
                component="span"
                fz={11}
                px={9}
                py={3}
                c="ink.1"
                style={{ fontFamily: MONO, border: '1px solid #3A3A38', borderRadius: 999 }}
              >
                {fact}
              </Box>
            ))}
          </Group>
        ) : (
          <Group
            gap={8}
            wrap="nowrap"
            align="flex-start"
            p="10px 12px"
            fz={12.5}
            style={{ background: '#FFF4E0', color: '#7A4A00', borderRadius: 12, lineHeight: 1.45 }}
          >
            <IconInfoCircle size={16} style={{ flexShrink: 0, marginTop: 1 }} aria-hidden />
            <span>
              {support === 'ios'
                ? "Safari can't talk to Bluetooth printers. Printing from an iPhone takes one extra app."
                : "This browser can't talk to Bluetooth printers. Printing works in Chrome or Edge."}
            </span>
          </Group>
        )}
        <Group gap={14}>
          {support === 'bluetooth' ? (
            <>
              <LightButton onClick={pickTemplate}>Pick a template</LightButton>
              <TextAction onClick={dialog.open}>No printer yet? Try the demo</TextAction>
            </>
          ) : (
            <>
              <LightButton
                onClick={() => {
                  setHelpOpened(true);
                }}
              >
                {support === 'ios' ? 'How to print from iPhone' : 'How to print'}
              </LightButton>
              <TextAction onClick={pickTemplate}>Pick a template</TextAction>
            </>
          )}
        </Group>
      </Stack>
      {dialog.element}
      {support !== 'bluetooth' && (
        <PrintHelpSheet
          opened={helpOpened}
          kind={support}
          onClose={() => {
            setHelpOpened(false);
          }}
        />
      )}
    </Box>
  );
}

function LightButton({ children, onClick }: { children: string; onClick: () => void }) {
  return (
    <Button
      variant="filled"
      color="ink.0"
      c="ink.9"
      size="md"
      mih={44}
      radius={12}
      onClick={onClick}
    >
      {children}
    </Button>
  );
}

function TextAction({ children, onClick }: { children: string; onClick: () => void }) {
  return (
    <Anchor
      component="button"
      type="button"
      c="ink.0"
      fz={13}
      fw={500}
      mih={44}
      underline="always"
      style={{ textUnderlineOffset: 3 }}
      onClick={onClick}
    >
      {children}
    </Anchor>
  );
}

/** A small paper strip, tilted: what the app makes. Decoration only. */
function PaperStrip({ desktop }: { desktop: boolean }) {
  return (
    <Box
      aria-hidden
      pos="absolute"
      w={desktop ? 84 : 70}
      c={INK}
      fw={700}
      fz={desktop ? 14 : 12}
      lh={1.1}
      ff="heading"
      right={desktop ? 56 : 16}
      top={desktop ? 22 : 58}
      p="8px 7px 10px"
      bg="white"
      style={{
        transform: 'rotate(4deg)',
        borderRadius: '2px 2px 0 0',
        boxShadow: '0 8px 18px rgba(0,0,0,.35)',
        WebkitMaskImage: 'linear-gradient(#000 85%, transparent)',
        maskImage: 'linear-gradient(#000 85%, transparent)',
      }}
    >
      Lasagna
      <Box component="span" display="block" fz={7} fw={500} mt={4} style={{ fontFamily: MONO }}>
        BEST BEFORE
      </Box>
      <Box
        component="span"
        display="block"
        fz={7}
        mt={5}
        px={3}
        py={2}
        fw={400}
        style={{ fontFamily: MONO, border: `1.5px solid ${INK}`, borderRadius: 3 }}
      >
        12.03.26
      </Box>
    </Box>
  );
}
