import { expect, test } from '@playwright/test';

test('the app loads, shows Home and logs no console error', async ({ page }) => {
  await page.clock.setFixedTime(new Date('2026-03-11T10:00:00'));
  const errors: string[] = [];
  page.on('console', (message) => {
    if (message.type() === 'error') {
      errors.push(message.text());
    }
  });
  page.on('pageerror', (error) => {
    errors.push(error.message);
  });

  await page.goto('/inkless-studio/');

  await expect(page.getByRole('heading', { name: 'Inkless Studio' })).toBeVisible();
  await expect(page).toHaveTitle('Inkless Studio');
  await expect(page.getByRole('button', { name: 'Strip' })).toBeVisible();
  await expect(page.getByRole('button', { name: 'Import .inkless' })).toBeVisible();
  expect(errors).toEqual([]);
});
