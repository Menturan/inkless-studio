import { Alert, Button, Stack, Text } from '@mantine/core';
import { IconPrinter } from '@tabler/icons-react';
import { useState } from 'react';
import type { Calibration, MediaProfile } from '../../media/types';
import { useSettings } from '../../storage';
import { SURFACES } from '../../theme';
import { friendlyPrinterError, toPrinterFailure } from '../errors/friendlyPrinterError';
import { geometryFor } from '../print/buildPrintJob';
import { runPrintJob } from '../print/runPrintJob';
import { printableCalibration } from '../print/startOffset';
import { usePrinterStore } from '../printer/printerStore';
import { useConnectDialog } from '../printer/useConnectDialog';
import { buildCalibrationJob } from './calibrationJob';
import { MmStepper } from './MmStepper';

const TEST_DARKNESS = 3;

interface CalibrationPanelProps {
  /** The roll with the values being tried; null while its details are not valid. */
  profile: MediaProfile | null;
  calibration: Calibration;
  onChange: (calibration: Calibration) => void;
}

/** Print a test pattern, then dial in start offset, pitch and side offset. */
export function CalibrationPanel({ profile, calibration, onChange }: CalibrationPanelProps) {
  const connection = usePrinterStore((store) => store.connection);
  const settings = useSettings();
  const dialog = useConnectDialog();
  const [printing, setPrinting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const cannotRetract = connection !== null && !connection.capabilities.canRetract;

  const printPattern = async () => {
    if (connection === null) {
      dialog.open();
      return;
    }
    if (profile === null) return;
    setPrinting(true);
    setError(null);
    try {
      await runPrintJob({
        connection,
        job: buildCalibrationJob(
          { ...profile, calibration: printableCalibration(profile.calibration, connection) },
          geometryFor(connection),
        ),
        darkness: TEST_DARKNESS,
        heatProtection: settings?.heatProtection ?? true,
        labelMode: false,
      });
    } catch (failure) {
      setError(friendlyPrinterError(toPrinterFailure(failure)));
    } finally {
      setPrinting(false);
    }
  };

  return (
    <Stack gap="md">
      <Text size="sm" c={SURFACES.muted}>
        The printer can&apos;t sense where a sticker starts, so each roll needs a little tuning.
        Print the test pattern, then compare its outlines with your stickers and adjust the values
        below. Print again to check.
      </Text>
      {error !== null && (
        <Alert color="red" role="alert">
          {error}
        </Alert>
      )}
      <Button
        variant="default"
        size="md"
        leftSection={<IconPrinter size={18} />}
        loading={printing}
        disabled={profile === null}
        onClick={() => void printPattern()}
      >
        {connection === null ? 'Connect printer to print test pattern' : 'Print test pattern'}
      </Button>
      <MmStepper
        label="Start offset"
        description="Blank paper before the first sticker. Use a negative value if the print starts too late."
        value={calibration.startOffsetMm}
        min={cannotRetract ? 0 : -20}
        max={50}
        onChange={(startOffsetMm) => {
          onChange({ ...calibration, startOffsetMm });
        }}
      />
      {cannotRetract && (
        <Text size="xs" c={SURFACES.muted} mt={-8}>
          The connected printer can&apos;t pull paper back, so the offset can&apos;t go below 0.
        </Text>
      )}
      <MmStepper
        label="Pitch adjust"
        description="Added to each sticker's distance. Change it if prints drift further off along the roll."
        value={calibration.pitchAdjustMm}
        min={-5}
        max={5}
        onChange={(pitchAdjustMm) => {
          onChange({ ...calibration, pitchAdjustMm });
        }}
      />
      <MmStepper
        label="Side offset"
        description="Moves the print sideways on the sticker. Positive moves it right."
        value={calibration.sideOffsetMm}
        min={-10}
        max={10}
        onChange={(sideOffsetMm) => {
          onChange({ ...calibration, sideOffsetMm });
        }}
      />
      {dialog.element}
    </Stack>
  );
}
