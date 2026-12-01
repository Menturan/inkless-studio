import { Stack } from '@mantine/core';
import { ROUTES } from '../routes';
import { Page } from '../ui/Page';
import { ScreenHeader } from '../ui/ScreenHeader';
import { AboutSettings } from './AboutSettings';
import { PrinterSettings } from './PrinterSettings';
import { PrintingSettings } from './PrintingSettings';
import { RollsSettings } from './RollsSettings';
import { ScreenSettings } from './ScreenSettings';
import { StorageSettings } from './StorageSettings';

/** `/settings`: printer, paper rolls, printing options, screen, storage and about. */
export function SettingsPage() {
  return (
    <Page>
      <ScreenHeader title="Settings" backTo={ROUTES.home} />
      <Stack gap={24}>
        <PrinterSettings />
        <RollsSettings />
        <PrintingSettings />
        <ScreenSettings />
        <StorageSettings />
        <AboutSettings />
      </Stack>
    </Page>
  );
}
