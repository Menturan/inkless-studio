import { Button, Stack, Text, UnstyledButton } from '@mantine/core';
import { IconChevronRight, IconPlus } from '@tabler/icons-react';
import { Link } from 'react-router';
import { SURFACES } from '../../theme';
import { describeRoll } from '../media/describeRoll';
import { useRolls } from '../media/useRolls';
import { ROUTES, rollPath } from '../routes';
import { SettingsSection } from './SettingsSection';

/** Paper rolls section: every roll (tap to edit or calibrate) and "Add roll". */
export function RollsSettings() {
  const rolls = useRolls();
  return (
    <SettingsSection title="Paper rolls">
      <Stack gap={8}>
        {(rolls ?? []).map((roll) => (
          <UnstyledButton
            key={roll.id}
            component={Link}
            to={rollPath(roll.id)}
            style={{
              display: 'flex',
              alignItems: 'center',
              gap: 12,
              minHeight: 52,
              padding: '6px 4px',
            }}
          >
            <Stack gap={0} style={{ flexGrow: 1, minWidth: 0 }}>
              <Text fw={600} size="sm" truncate>
                {roll.name}
              </Text>
              <Text size="xs" c={SURFACES.muted}>
                {describeRoll(roll)}
              </Text>
            </Stack>
            <IconChevronRight size={18} color={SURFACES.muted} aria-hidden />
          </UnstyledButton>
        ))}
      </Stack>
      <Button
        component={Link}
        to={ROUTES.newRoll}
        variant="default"
        leftSection={<IconPlus size={16} />}
      >
        Add roll
      </Button>
    </SettingsSection>
  );
}
