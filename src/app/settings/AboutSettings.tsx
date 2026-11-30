import { Anchor, Stack, Text } from '@mantine/core';
import { SettingsSection } from './SettingsSection';

export const SOURCE_URL = 'https://github.com/Menturan/inkless-studio';

/** About section: licence, source and credits. */
export function AboutSettings() {
  return (
    <SettingsSection title="About">
      <Stack gap={6}>
        <Text size="sm">
          Inkless Studio is free software under the AGPL-3.0 licence.{' '}
          <Anchor href={SOURCE_URL} target="_blank" rel="noreferrer">
            Source code
          </Anchor>
        </Text>
        <Text size="sm">
          The printer protocol is ported from{' '}
          <Anchor href="https://github.com/mrinalghosh/thermo" target="_blank" rel="noreferrer">
            mrinalghosh/thermo
          </Anchor>{' '}
          (MIT).
        </Text>
        <Text size="sm">The bundled fonts are used under the SIL Open Font License.</Text>
      </Stack>
    </SettingsSection>
  );
}
