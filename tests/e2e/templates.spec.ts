import { APP_URL, expect, test } from './support/app';
import type { Page } from '@playwright/test';

async function openPantryJar(page: Page): Promise<void> {
  await page.goto(APP_URL);
  await page.getByRole('link', { name: 'See all' }).click();
  await page.locator('label', { hasText: 'Kitchen' }).click();
  await expect(page.getByText('57 × 25 mm').first()).toBeVisible();
  await page.getByRole('button', { name: 'Use template Pantry jar' }).click();
  await expect(page.getByRole('button', { name: 'Rename design' })).toHaveText('Pantry jar');
  await page.getByRole('button', { name: 'Select Best before' }).click();
}

test.describe('with a Swedish browser', () => {
  test.use({ locale: 'sv-SE' });

  test('a template opens with Swedish text', async ({ page }) => {
    await openPantryJar(page);
    await expect(page.getByRole('textbox', { name: 'Text', exact: true })).toHaveValue(
      'BÄST FÖRE __ / __',
    );
  });
});

test.describe('with an English browser', () => {
  test.use({ locale: 'en-US' });

  test('the same template opens with English text', async ({ page }) => {
    await openPantryJar(page);
    await expect(page.getByRole('textbox', { name: 'Text', exact: true })).toHaveValue(
      'BEST BEFORE __ / __',
    );
  });
});
