import type { Page } from '@playwright/test';
import { APP_URL, expect, test } from './support/app';
import { checkerboardPng } from './support/png';

async function waitForServiceWorker(page: Page): Promise<void> {
  await page.goto(APP_URL);
  await expect(page.getByRole('heading', { name: 'Inkless Studio' })).toBeVisible();
  await page.evaluate(async () => {
    await navigator.serviceWorker.ready;
  });
  await page.waitForFunction(() => navigator.serviceWorker.controller !== null);
}

/**
 * Android posts the shared file as multipart form data to the manifest's share_target action, as
 * a navigation. A submitted form does the same. `field` is the form field the file arrives in.
 */
async function share(page: Page, field: string | null): Promise<void> {
  const png = [...checkerboardPng()];
  await page.evaluate(
    ({ bytes, name }) => {
      const form = document.createElement('form');
      form.method = 'POST';
      form.enctype = 'multipart/form-data';
      form.action = '/inkless-studio/share-target';
      if (name === null) {
        const text = document.createElement('input');
        text.name = 'text';
        text.value = 'no file here';
        form.append(text);
      } else {
        const input = document.createElement('input');
        input.type = 'file';
        input.name = name;
        const transfer = new DataTransfer();
        transfer.items.add(new File([new Uint8Array(bytes)], 'shared.png', { type: 'image/png' }));
        input.files = transfer.files;
        form.append(input);
      }
      document.body.append(form);
      form.submit();
    },
    { bytes: png, name: field },
  );
}

test('an image shared from another app opens as a strip', async ({ page }) => {
  await waitForServiceWorker(page);
  let shareUrl = '';
  page.on('framenavigated', (frame) => {
    if (frame === page.mainFrame() && frame.url().includes('#/share?ids=')) shareUrl = frame.url();
  });
  await share(page, 'image');

  await expect(page.getByRole('button', { name: 'Back' })).toBeVisible();
  const layers = page.getByRole('list', { name: 'Layers' });
  await expect(layers.getByRole('button', { name: /^Select / })).toHaveCount(1);
  const editorUrl = page.url();

  // A reload of the share page (an app update, say) opens the same strip instead of failing.
  expect(shareUrl).not.toBe('');
  await page.goto(shareUrl);
  await expect(page).toHaveURL(editorUrl);
  await page.goto(APP_URL);
  await expect(page.getByText('Shared photos', { exact: true })).toHaveCount(1);
});

test('a shared image is taken whatever form field it arrives in', async ({ page }) => {
  await waitForServiceWorker(page);
  await share(page, 'file');
  await expect(page.getByRole('button', { name: 'Back' })).toBeVisible();
  const layers = page.getByRole('list', { name: 'Layers' });
  await expect(layers.getByRole('button', { name: /^Select / })).toHaveCount(1);
});

test('a share without a picture says so', async ({ page }) => {
  await waitForServiceWorker(page);
  await share(page, null);
  await expect(page.getByRole('alert')).toContainText('No picture came with the share.');
});
