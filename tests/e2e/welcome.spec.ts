import { APP_URL, expect, test } from './support/app';

const HEADING = 'Labels and stickers from your pocket printer';

test('a first visit shows the welcome card, and Pick a template opens Templates', async ({
  page,
}) => {
  await page.goto(APP_URL);
  await expect(page.getByRole('heading', { name: HEADING })).toBeVisible();
  await page.getByRole('button', { name: 'Pick a template' }).click();
  await expect(page.getByRole('heading', { name: 'Templates' })).toBeVisible();
});

test('closing the welcome card hides it for good', async ({ page }) => {
  await page.goto(APP_URL);
  await page.getByRole('button', { name: 'Close welcome' }).click();
  await expect(page.getByRole('heading', { name: HEADING })).toBeHidden();
  await page.reload();
  // Wait for the (empty) design list: the card would show only once it has loaded.
  await expect(page.getByText(/^Nothing here yet/)).toBeVisible();
  await expect(page.getByRole('heading', { name: HEADING })).toBeHidden();
});
