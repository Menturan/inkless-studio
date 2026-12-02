import { expect, test } from './support/app';
import { APP_URL } from './support/app';

declare global {
  interface Window {
    __inklessDemoPrinter?: {
      printedJobs: { width: number; height: number; mode: string; data: Uint8Array }[];
    };
  }
}

test('a sudoku is chosen, changed and printed on the demo printer', async ({ page }) => {
  test.setTimeout(90_000);
  await page.goto(APP_URL);
  await page.getByRole('button', { name: /^Puzzles/ }).click();
  await page.getByRole('link', { name: /^Sudoku/ }).click();
  await expect(page.getByRole('heading', { level: 1, name: 'Sudoku' })).toBeVisible();

  await page.getByRole('radiogroup', { name: 'Level' }).getByText('Hard').click();
  const heading = page.getByLabel('Heading');
  await heading.fill('Sunday sudoku');
  await expect(page.getByRole('img', { name: 'Print preview' })).toBeVisible();
  const code = await page.getByRole('button', { name: /^Puzzle code/ }).getAttribute('aria-label');

  // What is changed is remembered for the next visit (typing is stored after a short pause).
  await page.waitForTimeout(800);
  await page.reload();
  await expect(page.getByLabel('Heading')).toHaveValue('Sunday sudoku');
  await expect(
    page.getByRole('radiogroup', { name: 'Level' }).getByRole('radio', { name: 'Hard' }),
  ).toBeChecked();
  await expect(page.getByRole('button', { name: /^Puzzle code/ })).toHaveAttribute(
    'aria-label',
    code ?? '',
  );

  await page.getByRole('button', { name: 'Print', exact: true }).click();
  await expect(page.getByRole('link', { name: 'Back to the puzzle' })).toBeVisible();
  await expect(page.getByRole('img', { name: 'Print preview' })).toBeVisible();

  await page.getByRole('button', { name: 'Connect printer' }).click();
  await page.getByRole('button', { name: 'Demo printer (no hardware)' }).click();
  await page.getByRole('button', { name: 'Print 1 copy' }).click();
  await expect(page.getByText('Printed 1 copy.')).toBeVisible({ timeout: 60_000 });

  const job = await page.evaluate(() => {
    const transport = window.__inklessDemoPrinter;
    if (transport === undefined) throw new Error('the demo printer is not exposed');
    const [first] = transport.printedJobs;
    return {
      count: transport.printedJobs.length,
      width: first?.width,
      mode: first?.mode,
      blackBytes: first === undefined ? 0 : first.data.filter((byte) => byte !== 0).length,
    };
  });
  expect(job.count).toBe(1);
  expect(job.width).toBe(384);
  expect(job.mode).toBe('1bpp');
  expect(job.blackBytes).toBeGreaterThan(0);
});
