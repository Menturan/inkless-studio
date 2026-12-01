import { expect, openTemplate, test } from './support/app';

test('picks another font from the picker, best fonts first, and the paper view renders it', async ({
  page,
}) => {
  await openTemplate(page, 'Freezer label');
  await page.getByRole('button', { name: 'Select Product name' }).click();

  await page.getByRole('button', { name: /^Font: / }).click();
  const picker = page.getByRole('dialog', { name: 'Font' });
  await expect(picker.getByRole('heading', { level: 3 }).first()).toHaveText(
    'Best on thermal paper',
  );
  await picker.getByLabel('Search fonts').fill('lobster');
  await picker.getByRole('button', { name: /Lobster/ }).click();
  await expect(picker).toBeHidden();

  const fontButton = page.getByRole('button', { name: /^Font: / });
  await expect(fontButton).toHaveText('Lobster');

  await page.getByText('Paper view', { exact: true }).click();
  await expect(page.getByRole('radio', { name: 'Paper view' })).toBeChecked();
  await expect(page.locator('canvas').first()).toBeVisible();
});
