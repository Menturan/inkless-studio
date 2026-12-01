import type { Page } from '@playwright/test';
import { APP_URL, expect, test, waitForSaved } from './support/app';

/** A new strip with one text saying `text`, saved by the autosave. */
async function newStripWithText(page: Page, text: string): Promise<void> {
  await page.goto(APP_URL);
  await page.getByRole('button', { name: /^Strip/ }).click();
  await expect(page.getByRole('button', { name: 'Back', exact: true })).toBeVisible();
  await page.getByRole('button', { name: 'Text', exact: true }).click();
  await page.getByRole('textbox', { name: 'Text', exact: true }).fill(text);
  await waitForSaved(page);
}

const dialog = (page: Page) => page.getByRole('dialog', { name: 'Save this design?' });

test('leaving a new design asks to save it, with its first text as the name', async ({ page }) => {
  await newStripWithText(page, 'Janne');
  await page.getByRole('button', { name: 'Back', exact: true }).click();
  await expect(dialog(page)).toBeVisible();
  const name = dialog(page).getByRole('textbox', { name: 'Name' });
  await expect(name).toHaveValue('Janne');
  await name.fill('Name tag for Janne');
  await dialog(page).getByRole('button', { name: 'Save', exact: true }).click();

  await expect(page).toHaveURL(/#\/$/);
  await page.getByText('Name tag for Janne').first().click();
  await expect(page.getByRole('button', { name: 'Rename design' })).toHaveText(
    'Name tag for Janne',
  );
  // Kept: leaving again does not ask.
  await page.getByRole('button', { name: 'Back', exact: true }).click();
  await expect(page).toHaveURL(/#\/$/);
  await expect(dialog(page)).toBeHidden();
});

test('a name given in the editor is suggested instead of the first text', async ({ page }) => {
  await newStripWithText(page, 'Janne');
  await page.getByRole('button', { name: 'Rename design' }).click();
  await page.getByRole('textbox', { name: 'Design name' }).fill('Name tags');
  await page.keyboard.press('Enter');
  await waitForSaved(page);
  await page.getByRole('button', { name: 'Back', exact: true }).click();
  await expect(dialog(page).getByRole('textbox', { name: 'Name' })).toHaveValue('Name tags');
});

test('"Don\'t save" deletes the new design', async ({ page }) => {
  await newStripWithText(page, 'Throwaway');
  await page.getByRole('button', { name: 'Back', exact: true }).click();
  await dialog(page).getByRole('button', { name: "Don't save" }).click();
  await expect(page).toHaveURL(/#\/$/);
  await expect(page.getByText('Strip', { exact: true }).first()).toBeVisible();
  await expect(page.getByText('Throwaway')).toHaveCount(0);
  await expect(page.getByRole('button', { name: 'Options for Strip' })).toHaveCount(0);
});

test('a new design left unchanged is deleted without asking', async ({ page }) => {
  await page.goto(APP_URL);
  await page.getByRole('button', { name: /^Strip/ }).click();
  await expect(page.getByRole('button', { name: 'Back', exact: true })).toBeVisible();
  await page.getByRole('button', { name: 'Back', exact: true }).click();
  await expect(page).toHaveURL(/#\/$/);
  await expect(page.getByText('Deleted "Strip". It had nothing in it.')).toBeVisible();
  await expect(page.getByRole('button', { name: 'Options for Strip' })).toHaveCount(0);
});

test('the browser back button asks too, and "Keep editing" stays', async ({ page }) => {
  await newStripWithText(page, 'Janne');
  await page.goBack();
  await expect(dialog(page)).toBeVisible();
  await dialog(page).getByRole('button', { name: 'Keep editing' }).click();
  await expect(dialog(page)).toBeHidden();
  await expect(page).toHaveURL(/#\/edit\//);
  await expect(page.getByRole('button', { name: 'Back', exact: true })).toBeVisible();
});
