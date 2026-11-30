import { expect, openTemplate, test } from './support/app';

// The part of the app's test hook (`src/app/printer/printerStore.ts`) these tests read.
declare global {
  interface Window {
    __inklessDemoPrinter?: {
      printedJobs: { width: number; height: number; mode: string; data: Uint8Array }[];
    };
  }
}

// The Freezer label template prints on the built-in "Sticker roll 57 × 25 mm".
const DOTS_PER_MM = 8;
const LABEL_HEIGHT_MM = 25;
const GAP_MM = 3; // gap between stickers of that roll; the calibration is neutral (no offsets)
const COPIES = 3;
const PITCH_DOTS = (LABEL_HEIGHT_MM + GAP_MM) * DOTS_PER_MM; // 224 rows per sticker
const EXPECTED_ROWS = COPIES * PITCH_DOTS; // 672: no leading blank, the last gap is included
const PRINTER_WIDTH_DOTS = 384;

test('printing three stickers on the demo printer sends one correct job', async ({ page }) => {
  test.setTimeout(60_000);
  await openTemplate(page, 'Freezer label');
  await page.getByRole('button', { name: 'Print', exact: true }).click();

  await page.getByRole('button', { name: 'More copies' }).click();
  await page.getByRole('button', { name: 'More copies' }).click();
  await expect(page.getByLabel('Copies', { exact: true })).toHaveText(String(COPIES));
  await expect(page.getByLabel('Pitch')).toContainText(`${String(PITCH_DOTS / DOTS_PER_MM)}.0 mm`);

  await page.getByRole('button', { name: 'Connect printer' }).click();
  await page.getByRole('button', { name: 'Demo printer (no hardware)' }).click();
  await page.getByRole('button', { name: `Print ${String(COPIES)} stickers` }).click();
  // The simulated printer feeds paper at a realistic pace, so the job takes a few seconds.
  await expect(page.getByText('Printed 3 copies.')).toBeVisible({ timeout: 30_000 });

  const job = await page.evaluate(() => {
    const transport = window.__inklessDemoPrinter;
    if (transport === undefined) throw new Error('the demo printer is not exposed');
    const [first] = transport.printedJobs;
    return {
      count: transport.printedJobs.length,
      width: first?.width,
      height: first?.height,
      mode: first?.mode,
      blackBytes: first === undefined ? 0 : first.data.filter((byte) => byte !== 0).length,
      bytesPerRow: first === undefined ? 0 : first.data.length / first.height,
    };
  });
  expect(job.count).toBe(1);
  expect(job.width).toBe(PRINTER_WIDTH_DOTS);
  expect(job.mode).toBe('1bpp');
  expect(job.height).toBe(EXPECTED_ROWS);
  expect(job.bytesPerRow).toBe(PRINTER_WIDTH_DOTS / 8);
  expect(job.blackBytes).toBeGreaterThan(0);
});
