import { expect, openTemplate, test, waitForSaved } from './support/app';

test('a template can be edited, is saved and survives a reload', async ({ page }) => {
  await openTemplate(page, 'Freezer label');

  await page.getByRole('button', { name: 'Select Product name' }).click();
  const text = page.getByRole('textbox', { name: 'Text', exact: true });
  await expect(text).toHaveValue('Lasagna');
  await text.fill('Meatballs');
  await waitForSaved(page);

  await page.reload();
  await page.getByRole('button', { name: 'Select Product name' }).click();
  await expect(page.getByRole('textbox', { name: 'Text', exact: true })).toHaveValue('Meatballs');
});

test('undo restores a changed text and redo applies it again', async ({ page }) => {
  await openTemplate(page, 'Freezer label');
  await page.getByRole('button', { name: 'Select Product name' }).click();
  const text = page.getByRole('textbox', { name: 'Text', exact: true });
  await text.fill('Soup');
  // A text edit is one undo step once the field loses focus.
  await page.getByRole('heading', { name: 'Text' }).click();
  await expect(page.getByRole('button', { name: 'Undo' })).toBeEnabled();

  await page.getByRole('button', { name: 'Undo' }).click();
  await expect(text).toHaveValue('Lasagna');

  await page.getByRole('button', { name: 'Redo' }).click();
  await expect(text).toHaveValue('Soup');
});

test('a QR code gets a scannability verdict and can change its dot style', async ({ page }) => {
  await page.goto('/inkless-studio/');
  await page.getByRole('button', { name: /^Strip/ }).click();
  await expect(page.getByRole('button', { name: 'Back' })).toBeVisible();

  await page.getByRole('button', { name: 'QR', exact: true }).click();
  await page.getByLabel('Link').fill('https://example.com/inkless');
  await expect(page.getByRole('status').filter({ hasText: 'Scans at this size' })).toBeVisible();

  const roundDots = page.getByRole('button', { name: 'Round dots' });
  await roundDots.click();
  await expect(roundDots).toHaveAttribute('aria-pressed', 'true');
  await expect(page.getByRole('status').filter({ hasText: 'Scans at this size' })).toBeVisible();
});

test('on a phone the size chip and the length tab open the page settings', async ({ page }) => {
  await page.setViewportSize({ width: 375, height: 812 });
  await page.goto('/inkless-studio/');
  await page.getByRole('button', { name: /^Strip/ }).click();
  await expect(page.getByRole('button', { name: 'Back' })).toBeVisible();

  await page.getByRole('button', { name: /^Page settings: Strip 48 × 60 mm/ }).click();
  const length = page.getByRole('textbox', { name: 'Length (mm)' });
  await length.fill('30');
  await length.press('Enter');
  await page.getByRole('button', { name: 'Close panel' }).click();
  await expect(length).toBeHidden();

  await expect(
    page.getByRole('button', { name: /^Page settings: Strip 48 × 30 mm/ }),
  ).toBeVisible();
  await page.getByRole('button', { name: 'Length 30 mm, change' }).click();
  await expect(page.getByRole('textbox', { name: 'Length (mm)' })).toHaveValue('30');
});
