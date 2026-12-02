import { ActionIcon, Group, Stack, Text } from '@mantine/core';
import { IconSettings } from '@tabler/icons-react';
import { fileOpen } from 'browser-fs-access';
import { useState } from 'react';
import { Link, useNavigate } from 'react-router';
import { dismissWelcome, isWelcomeDismissed } from '../../lib/welcomeDismissal';
import type { Template } from '../../document/schema';
import type { MediaProfile } from '../../media/types';
import { useProjects } from '../../storage';
import { SURFACES } from '../../theme';
import {
  createBanner,
  createFromTemplate,
  createLabel,
  createStrip,
} from '../designs/createDesign';
import { createStripFromImages } from '../designs/stripFromImages';
import { friendlyError, isUserCancel } from '../errors/friendlyError';
import { RollPicker } from '../media/RollPicker';
import { useRolls } from '../media/useRolls';
import { showError } from '../notify';
import { editPath, ROUTES } from '../routes';
import { Logo } from '../ui/Logo';
import { printSupport } from '../printer/printSupport';
import { Page } from '../ui/Page';
import { HomeActions } from './HomeActions';
import { NewSection } from './NewSection';
import { PrinterCard } from './PrinterCard';
import { RecentList } from './RecentList';
import { TemplatesRow } from './TemplatesRow';
import { WelcomeCard } from './WelcomeCard';

/** Home: printer, start a design, templates, recent designs, import. */
export function HomePage() {
  const navigate = useNavigate();
  const listing = useProjects();
  const rolls = useRolls();
  const [pickingRoll, setPickingRoll] = useState(false);
  const [welcomeDismissed, setWelcomeDismissed] = useState(isWelcomeDismissed);

  const open = async (create: () => Promise<{ id: string }>) => {
    try {
      const created = await create();
      await navigate(editPath(created.id));
    } catch (error) {
      if (!isUserCancel(error)) showError(friendlyError(error));
    }
  };

  return (
    <Page>
      <Stack gap={22}>
        <Group justify="space-between" py={12} wrap="nowrap">
          <Group gap={10} wrap="nowrap">
            <Logo />
            <Text
              component="h1"
              m={0}
              fz={20}
              fw={700}
              ff="heading"
              style={{ letterSpacing: '-0.02em' }}
            >
              Inkless Studio
            </Text>
          </Group>
          <ActionIcon
            component={Link}
            to={ROUTES.settings}
            variant="subtle"
            color="ink.9"
            size={44}
            radius={12}
            aria-label="Settings"
          >
            <IconSettings size={22} />
          </ActionIcon>
        </Group>

        {listing?.projects.length === 0 && !welcomeDismissed && (
          <WelcomeCard
            support={printSupport()}
            onClose={() => {
              dismissWelcome();
              setWelcomeDismissed(true);
            }}
          />
        )}

        <PrinterCard />

        <NewSection
          onStrip={() => void open(createStrip)}
          onLabel={() => {
            setPickingRoll(true);
          }}
          onBanner={() => void open(createBanner)}
          onPuzzles={() => void navigate(ROUTES.puzzles)}
          onPhoto={() =>
            void open(async () => {
              const photo = await fileOpen({ description: 'Photo', mimeTypes: ['image/*'] });
              return createStripFromImages([photo], 'Photo');
            })
          }
        />

        <TemplatesRow
          onPick={(template: Template) => void open(() => createFromTemplate(template))}
        />

        {listing === undefined ? (
          <Text size="sm" c={SURFACES.muted}>
            Loading your designs…
          </Text>
        ) : (
          <RecentList listing={listing} now={new Date()} />
        )}

        <HomeActions />
      </Stack>

      <RollPicker
        opened={pickingRoll}
        onClose={() => {
          setPickingRoll(false);
        }}
        title="Which roll is the label for?"
        rolls={rolls ?? []}
        onPick={(roll: MediaProfile) => {
          setPickingRoll(false);
          void open(() => createLabel(roll));
        }}
      />
    </Page>
  );
}
