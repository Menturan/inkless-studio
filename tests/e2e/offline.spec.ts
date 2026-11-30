import { APP_URL, expect, test } from './support/app';

test('Home loads again from the service worker while offline', async ({ page, context }) => {
  await page.goto(APP_URL);
  await expect(page.getByRole('heading', { name: 'Inkless Studio' })).toBeVisible();

  await page.evaluate(async () => {
    await navigator.serviceWorker.ready;
  });
  // The worker controls the page from the next navigation or once it has claimed the clients.
  await page.waitForFunction(() => navigator.serviceWorker.controller !== null);

  await context.setOffline(true);
  await page.reload();
  await expect(page.getByRole('heading', { name: 'Inkless Studio' })).toBeVisible();
});
