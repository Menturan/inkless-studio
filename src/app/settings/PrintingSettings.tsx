import { Stack, Switch } from '@mantine/core';
import { updateSettings, useSettings, type SettingsPatch } from '../../storage';
import { friendlyError } from '../errors/friendlyError';
import { showError } from '../notify';
import { SettingsSection } from './SettingsSection';

/** Printing section: orientation, heat protection and the experimental label mode. */
export function PrintingSettings() {
  const settings = useSettings();
  const change = (patch: SettingsPatch) => {
    updateSettings(patch).catch((error: unknown) => {
      showError(friendlyError(error));
    });
  };
  return (
    <SettingsSection title="Printing">
      <Stack gap="md">
        <Switch
          label="Printer prints upside down"
          description="Turn on if your prints come out rotated by 180°."
          checked={settings?.rotate180 ?? false}
          disabled={settings === undefined}
          onChange={(event) => {
            change({ rotate180: event.currentTarget.checked });
          }}
        />
        <Switch
          label="Heat protection"
          description="Lowers the darkness when the print head gets hot."
          checked={settings?.heatProtection ?? true}
          disabled={settings === undefined}
          onChange={(event) => {
            change({ heatProtection: event.currentTarget.checked });
          }}
        />
        <Switch
          label="Experimental: printer label mode"
          description="Uses the printer's own sticker mode. Untested; leave off unless you are trying it."
          checked={settings?.experimentalLabelMode ?? false}
          disabled={settings === undefined}
          onChange={(event) => {
            change({ experimentalLabelMode: event.currentTarget.checked });
          }}
        />
      </Stack>
    </SettingsSection>
  );
}
