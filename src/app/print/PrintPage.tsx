import { ActionIcon, Alert, Box, Loader, Stack, Text } from '@mantine/core';
import { notifications } from '@mantine/notifications';
import { IconArrowLeft } from '@tabler/icons-react';
import { useEffect, useMemo, useRef, useState } from 'react';
import { Link, useParams } from 'react-router';
import type { InklessDocument } from '../../document/schema';
import type { PrintMode, Raster } from '../../raster/types';
import { getImage, updateSettings, useProject, useSettings } from '../../storage';
import { friendlyError } from '../errors/friendlyError';
import { friendlyPrinterError, toPrinterFailure } from '../errors/friendlyPrinterError';
import { describeRoll } from '../media/describeRoll';
import { RollPicker } from '../media/RollPicker';
import { resolveMedia, rollSizeDiffers } from '../media/resolveMedia';
import { useRolls } from '../media/useRolls';
import { showError, showSuccess } from '../notify';
import { usePrinterStore } from '../printer/printerStore';
import { useConnectDialog } from '../printer/useConnectDialog';
import { editPath, ROUTES, rollPath } from '../routes';
import { composePrintJob, geometryFor, renderPrintPage } from './buildPrintJob';
import { PitchBadge } from './PitchBadge';
import { printPageDeps } from './printJobDeps';
import styles from './PrintSheet.module.css';
import { PrintSheet } from './PrintSheet';
import { RollPreview } from './RollPreview';
import { runPrintJob } from './runPrintJob';
import { effectiveMode } from './printMode';
import { savePrintSettings } from './savePrintSettings';
import { printableCalibration, startOffsetWarning } from './startOffset';

const MAX_COPIES = 99;

async function loadAsset(assetId: string): Promise<Blob> {
  return (await getImage(assetId)).blob;
}

/** `/print/:id`: preview of the job on the roll, print settings, and the Print button. */
export function PrintPage() {
  const { id = '' } = useParams();
  const loaded = useProject(id);
  // The design is read once: saving print settings must not re-render the page.
  const [snapshot, setSnapshot] = useState<InklessDocument | null>(null);
  if (snapshot === null && loaded) setSnapshot(loaded);

  if (loaded === null && snapshot === null) {
    return (
      <Alert m="md" color="gray" title="Design not found">
        This design doesn&apos;t exist any more.{' '}
        <Text component={Link} to={ROUTES.home} c="cobalt.6">
          Back to Home
        </Text>
      </Alert>
    );
  }
  if (snapshot === null) {
    return (
      <Box p="xl" ta="center">
        <Loader color="ink.9" />
      </Box>
    );
  }
  return <PrintScreen design={snapshot} />;
}

function PrintScreen({ design }: { design: InklessDocument }) {
  const rolls = useRolls();
  const settings = useSettings();
  const connection = usePrinterStore((store) => store.connection);
  const status = usePrinterStore((store) => store.status);
  const dialog = useConnectDialog();

  const [copies, setCopies] = useState(design.printSettings.copies);
  const [mode, setMode] = useState<PrintMode>(design.printSettings.mode);
  const [darkness, setDarkness] = useState(design.printSettings.darkness);
  const [rollId, setRollId] = useState<string | null>(null);
  const [pickingRoll, setPickingRoll] = useState(false);
  const [page, setPage] = useState<Raster | null>(null);
  const [renderError, setRenderError] = useState<string | null>(null);
  const [printError, setPrintError] = useState<string | null>(null);
  const [progress, setProgress] = useState<number | null>(null);
  const abortRef = useRef<AbortController | null>(null);

  const profile = useMemo(
    () => (rolls === undefined ? null : resolveMedia(design.format, rolls, rollId)),
    [design.format, rolls, rollId],
  );
  const calibration = design.printSettings.calibration ?? profile?.calibration ?? null;
  const geometry = useMemo(
    () => geometryFor(connection),
    // Only the numbers matter, not the connection object.
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [connection?.capabilities.widthDots, connection?.capabilities.dotsPerMm],
  );
  const rotate180 = settings?.rotate180;
  const printMode = effectiveMode(mode, connection);
  const jobCalibration = useMemo(
    () => (calibration === null ? null : printableCalibration(calibration, connection)),
    [calibration, connection],
  );
  const sideOffsetMm = calibration?.sideOffsetMm;

  useEffect(() => {
    if (rotate180 === undefined || calibration === null) return;
    let cancelled = false;
    renderPrintPage(
      { content: design, geometry, calibration, mode: printMode, rotate180, loadAsset },
      printPageDeps,
    ).then(
      (raster) => {
        if (cancelled) return;
        setPage(raster);
        setRenderError(null);
      },
      (error: unknown) => {
        if (cancelled) return;
        setPage(null);
        setRenderError(friendlyError(error));
      },
    );
    return () => {
      cancelled = true;
    };
    // Calibration only matters here through its side offset (where the band sits on a label).
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [design, geometry, sideOffsetMm, printMode, rotate180]);

  const job = useMemo(
    () =>
      page === null || profile === null || jobCalibration === null
        ? null
        : composePrintJob(page, profile, jobCalibration, copies, geometry.dotsPerMm),
    [page, profile, jobCalibration, copies, geometry.dotsPerMm],
  );

  const remember = (patch: Parameters<typeof savePrintSettings>[1]) => {
    savePrintSettings(design.id, patch).catch((error: unknown) => {
      showError(friendlyError(error));
    });
  };

  const print = async () => {
    if (connection === null || job === null || settings === undefined) return;
    const controller = new AbortController();
    abortRef.current = controller;
    setPrintError(null);
    setProgress(0);
    try {
      await runPrintJob({
        connection,
        job,
        darkness,
        heatProtection: settings.heatProtection,
        labelMode: settings.experimentalLabelMode,
        signal: controller.signal,
        onProgress: setProgress,
      });
      showSuccess(copies === 1 ? 'Printed 1 copy.' : `Printed ${String(copies)} copies.`);
    } catch (error) {
      const failure = toPrinterFailure(error);
      if (failure === 'aborted') notifications.show({ message: friendlyPrinterError(failure) });
      else setPrintError(friendlyPrinterError(failure));
    } finally {
      abortRef.current = null;
      setProgress(null);
    }
  };

  if (profile === null || calibration === null) {
    return (
      <Box p="xl" ta="center">
        <Loader color="ink.9" />
      </Box>
    );
  }

  const connected = connection !== null;
  const printerSummary = connected
    ? [
        connection.name ?? 'Printer',
        connection.experimental ? 'Experimental' : null,
        status?.batteryPercent == null ? null : `${String(status.batteryPercent)}%`,
        status?.temperatureC == null ? null : `${String(status.temperatureC)} °C`,
      ]
        .filter((part) => part !== null)
        .join(' · ')
    : null;
  const noun = profile.kind === 'die-cut' && design.format.kind === 'label' ? 'stickers' : 'copies';
  const printLabel = !connected
    ? 'Connect printer'
    : copies === 1
      ? 'Print 1 copy'
      : `Print ${String(copies)} ${noun}`;
  const designed = design.format;
  const sizeWarning =
    designed.kind === 'label' && rollSizeDiffers(designed, profile)
      ? `This roll's labels are ${String(profile.widthMm)} × ${String(profile.heightMm)} mm, but the design is ${String(designed.widthMm)} × ${String(designed.heightMm)} mm.`
      : null;
  const warnings = [sizeWarning, startOffsetWarning(calibration, connection)].filter(
    (warning) => warning !== null,
  );
  const rollWarning = warnings.length > 0 ? warnings.join(' ') : null;

  return (
    <div className={styles.layout}>
      <div className={styles.preview}>
        <ActionIcon
          component={Link}
          to={editPath(design.id)}
          variant="subtle"
          color="ink.9"
          size={44}
          radius={12}
          aria-label="Back to the editor"
          style={{ position: 'absolute', left: 8, top: 8 }}
        >
          <IconArrowLeft size={22} />
        </ActionIcon>
        <div className={styles.roll}>
          {job !== null && <RollPreview job={job} />}
          {job === null && renderError === null && (
            <Stack align="center" py="xl">
              <Loader color="ink.9" />
              <Text size="sm">Preparing the preview…</Text>
            </Stack>
          )}
          {renderError !== null && (
            <Alert color="red" role="alert" title="The preview couldn't be made">
              {renderError}
            </Alert>
          )}
        </div>
        {job !== null && <PitchBadge pitchMm={job.pitchMm} />}
      </div>

      <PrintSheet
        printerSummary={printerSummary}
        rollName={profile.name}
        rollDetail={`${describeRoll(profile)}${design.printSettings.calibration === null ? '' : ' · custom calibration'}`}
        rollWarning={rollWarning}
        onChangeRoll={() => {
          setPickingRoll(true);
        }}
        calibrateTo={rollPath(profile.id)}
        copies={copies}
        maxCopies={MAX_COPIES}
        onCopies={(next) => {
          setCopies(next);
          remember({ copies: next });
        }}
        mode={printMode}
        modes={connection?.capabilities.modes ?? ['1bpp', '4bpp']}
        onMode={(next) => {
          setMode(next);
          remember({ mode: next });
        }}
        darkness={darkness}
        onDarkness={(next) => {
          setDarkness(next);
          remember({ darkness: next });
        }}
        printLabel={printLabel}
        ready={!connected || (job !== null && settings !== undefined)}
        progress={progress}
        error={printError}
        onPrint={() => {
          if (connected) void print();
          else dialog.open();
        }}
        onCancel={() => abortRef.current?.abort()}
      />

      <RollPicker
        opened={pickingRoll}
        onClose={() => {
          setPickingRoll(false);
        }}
        title="Choose a roll"
        rolls={rolls ?? []}
        selectedId={profile.id}
        onPick={(roll) => {
          setPickingRoll(false);
          setRollId(roll.id);
          updateSettings({ lastMediaProfileId: roll.id }).catch((error: unknown) => {
            showError(friendlyError(error));
          });
        }}
      />
      {dialog.element}
    </div>
  );
}
