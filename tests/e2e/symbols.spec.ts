import { APP_URL, expect, test } from './support/app';

test('the Symbol tool adds an icon layer and an emoji text layer', async ({ page }) => {
  await page.goto(APP_URL);
  await page.getByRole('button', { name: /^Strip/ }).click();
  await expect(page.getByRole('button', { name: 'Back' })).toBeVisible();
  const layers = page.getByRole('list', { name: 'Layers' });

  await page.getByRole('button', { name: 'Symbol', exact: true }).click();
  const picker = page.getByRole('dialog', { name: 'Add a symbol' });
  await picker.getByRole('textbox', { name: 'Search icons' }).fill('box');
  const box = picker.getByRole('button', { name: 'Box', exact: true });
  await expect(box).toBeEnabled();
  await box.click();
  await expect(picker).toBeHidden();
  await expect(layers.getByRole('button', { name: /^Select / })).toHaveCount(1);
  await expect(layers.getByRole('button', { name: 'Select Box' })).toBeVisible();

  await page.getByRole('button', { name: 'Symbol', exact: true }).click();
  await picker.getByText('Emoji', { exact: true }).click();
  await picker.getByRole('textbox', { name: 'Search emoji' }).fill('fire');
  await picker.getByRole('button', { name: 'fire', exact: true }).click();
  await expect(picker).toBeHidden();
  await expect(layers.getByRole('button', { name: /^Select / })).toHaveCount(2);
  await expect(layers.getByRole('button', { name: 'Select 🔥' })).toBeVisible();

  await page.getByText('Paper view', { exact: true }).click();
  await expect(page.getByRole('radio', { name: 'Paper view' })).toBeChecked();
  await expect(page.locator('canvas').first()).toBeVisible();
});
