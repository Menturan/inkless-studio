import { Alert, Box, Button, Loader, Stack, Text } from '@mantine/core';
import { useDisclosure } from '@mantine/hooks';
import { useMemo, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router';
import { NEUTRAL_CALIBRATION, type Calibration, type MediaProfile } from '../../media/types';
import { deleteMediaProfile, resetMediaProfile, saveMediaProfile } from '../../storage';
import { friendlyError } from '../errors/friendlyError';
import { useRolls } from '../media/useRolls';
import { showError, showSuccess } from '../notify';
import { ROUTES, rollPath } from '../routes';
import { ConfirmModal } from '../ui/ConfirmModal';
import { Page } from '../ui/Page';
import { ScreenHeader } from '../ui/ScreenHeader';
import { CalibrationPanel } from './CalibrationPanel';
import { NEW_ROLL_VALUES, valuesFromProfile, validateRoll, type RollFormValues } from './rollForm';
import { RollDetailsForm } from './RollDetailsForm';
import { SettingsSection } from './SettingsSection';

/** `/settings/rolls/new` and `/settings/rolls/:id`: edit a roll and calibrate it. */
export function RollEditorPage({ isNew = false }: { isNew?: boolean }) {
  const { id = '' } = useParams();
  const rolls = useRolls();
  if (rolls === undefined) {
    return (
      <Box p="xl" ta="center">
        <Loader color="ink.9" />
      </Box>
    );
  }
  if (isNew) return <RollEditor key="new" roll={null} />;
  const roll = rolls.find((candidate) => candidate.id === id);
  if (roll === undefined) {
    return (
      <Page>
        <ScreenHeader title="Roll" backTo={ROUTES.settings} />
        <Alert color="gray" title="Roll not found">
          This roll doesn&apos;t exist any more.{' '}
          <Text component={Link} to={ROUTES.settings} c="cobalt.6">
            Back to Settings
          </Text>
        </Alert>
      </Page>
    );
  }
  return <RollEditor key={roll.id} roll={roll} />;
}

function RollEditor({ roll }: { roll: MediaProfile | null }) {
  const navigate = useNavigate();
  const [newId] = useState(() => `custom-${crypto.randomUUID()}`);
  const [values, setValues] = useState<RollFormValues>(
    roll === null ? NEW_ROLL_VALUES : valuesFromProfile(roll),
  );
  const [calibration, setCalibration] = useState<Calibration>(
    roll?.calibration ?? NEUTRAL_CALIBRATION,
  );
  const [attempted, setAttempted] = useState(false);
  const [saving, setSaving] = useState(false);
  const [deleting, confirmDelete] = useDisclosure(false);

  const builtIn = roll?.builtIn === true;
  const validation = useMemo(
    () => validateRoll(values, { id: roll?.id ?? newId, calibration, builtIn }),
    [values, roll?.id, newId, calibration, builtIn],
  );

  const save = async () => {
    setAttempted(true);
    if (!validation.ok) return;
    setSaving(true);
    try {
      await saveMediaProfile(validation.profile);
      showSuccess('Roll saved.');
      if (roll === null) await navigate(rollPath(validation.profile.id), { replace: true });
    } catch (error) {
      showError(friendlyError(error));
    } finally {
      setSaving(false);
    }
  };

  const leave = async (action: () => Promise<void>, done: string) => {
    try {
      await action();
      showSuccess(done);
      await navigate(ROUTES.settings);
    } catch (error) {
      showError(friendlyError(error));
    }
  };

  return (
    <Page>
      <ScreenHeader
        title={roll === null ? 'New roll' : roll.name}
        backTo={ROUTES.settings}
        backLabel="Back to Settings"
      />
      <Stack gap={24}>
        <SettingsSection title="Roll">
          <RollDetailsForm
            values={values}
            errors={attempted && !validation.ok ? validation.errors : {}}
            geometryLocked={builtIn}
            onChange={setValues}
          />
        </SettingsSection>

        {roll !== null && (
          <SettingsSection title="Calibrate">
            <CalibrationPanel
              profile={validation.ok ? validation.profile : null}
              calibration={calibration}
              onChange={setCalibration}
            />
          </SettingsSection>
        )}

        <Stack gap="sm">
          <Button size="lg" h={56} radius={16} loading={saving} onClick={() => void save()}>
            Save
          </Button>
          {builtIn && (
            <Button
              variant="default"
              onClick={() => {
                void leave(() => resetMediaProfile(roll.id), 'Roll reset to its default.');
              }}
            >
              Reset to default
            </Button>
          )}
          {roll !== null && !builtIn && (
            <Button variant="default" color="red" onClick={confirmDelete.open}>
              Delete roll
            </Button>
          )}
        </Stack>
      </Stack>
      {roll !== null && (
        <ConfirmModal
          opened={deleting}
          title="Delete this roll?"
          message={`"${roll.name}" will be deleted. Designs made for it keep their size. This can't be undone.`}
          confirmLabel="Delete"
          onCancel={confirmDelete.close}
          onConfirm={() => {
            confirmDelete.close();
            void leave(() => deleteMediaProfile(roll.id), 'Roll deleted.');
          }}
        />
      )}
    </Page>
  );
}
