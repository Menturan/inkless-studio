import { APP_URL, expect, test } from './support/app';

test('the app loads, shows Home and logs no console error', async ({ page }) => {
  await page.goto(APP_URL);

  await expect(page.getByRole('heading', { name: 'Inkless Studio' })).toBeVisible();
  await expect(page).toHaveTitle('Inkless Studio');
  await expect(page.getByRole('button', { name: /^Strip/ })).toBeVisible();
  await expect(page.getByRole('button', { name: 'Import .inkless' })).toBeVisible();
});
