import { APP_URL, expect, test } from './support/app';

test('a roll calibration change is saved and shown again', async ({ page }) => {
  await page.goto(APP_URL);
  await page
    .getByRole('link', { name: 'Settings' })
    .or(page.getByRole('button', { name: 'Settings' }))
    .click();

  const rolls = page.getByRole('region', { name: 'Paper rolls' });
  await rolls.getByRole('link', { name: /Sticker roll 57 × 25 mm/ }).click();

  const startOffset = page.getByRole('textbox', { name: 'Start offset', exact: true });
  await expect(startOffset).toBeVisible();
  await page.getByRole('button', { name: 'Increase start offset by 0.1 mm' }).click();
  await expect(startOffset).toHaveValue('0.1 mm');
  await page.getByRole('button', { name: 'Save', exact: true }).click();
  await expect(page.getByText('Roll saved.')).toBeVisible();

  await page.getByRole('link', { name: 'Back to Settings' }).click();
  await rolls.getByRole('link', { name: /Sticker roll 57 × 25 mm/ }).click();
  await expect(page.getByRole('textbox', { name: 'Start offset', exact: true })).toHaveValue(
    '0.1 mm',
  );
});
