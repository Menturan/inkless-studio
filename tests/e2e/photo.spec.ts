import { APP_URL, expect, test } from './support/app';
import { checkerboardPng } from './support/png';

test('a photo becomes a strip with an image layer that renders on paper', async ({ page }) => {
  // The app opens files through the File System Access API when the browser has it, and Playwright
  // cannot drive that picker. Without it the app falls back to a file input, which it can.
  await page.addInitScript(() => {
    Reflect.deleteProperty(window, 'showOpenFilePicker');
  });
  await page.goto(APP_URL);

  const chooser = page.waitForEvent('filechooser');
  await page.getByRole('button', { name: 'From photo' }).click();
  await (
    await chooser
  ).setFiles({ name: 'checkerboard.png', mimeType: 'image/png', buffer: checkerboardPng() });

  await expect(page.getByRole('button', { name: 'Back' })).toBeVisible();
  const layers = page.getByRole('list', { name: 'Layers' });
  await expect(layers.getByRole('button', { name: /^Select / })).toHaveCount(1);

  await page.getByText('Paper view', { exact: true }).click();
  await expect(page.getByRole('radio', { name: 'Paper view' })).toBeChecked();
  await expect(page.locator('canvas').first()).toBeVisible();
});
