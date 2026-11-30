import { expect, test as base, type Page } from '@playwright/test';

/** Every test runs at the same fixed moment, away from midnight and DST changes. */
export const FIXED_NOW = new Date('2026-03-11T10:00:00');

export const APP_URL = '/inkless-studio/';

/**
 * `test` with a fixed clock and a console watch: any console error or uncaught page error fails
 * the test when it ends. Each test gets a fresh browser context, so storage starts empty.
 */
export const test = base.extend<{ watch: undefined }>({
  watch: [
    async ({ page }, use) => {
      const errors: string[] = [];
      page.on('console', (message) => {
        if (message.type() === 'error') errors.push(message.text());
      });
      page.on('pageerror', (error) => {
        errors.push(error.message);
      });
      await page.clock.setFixedTime(FIXED_NOW);
      await use(undefined);
      expect(errors).toEqual([]);
    },
    { auto: true },
  ],
});

export { expect };

/** The library offers each template as a card; picking one opens the editor on a copy. */
export async function openTemplate(page: Page, name: string): Promise<void> {
  await page.goto(APP_URL);
  await page.getByRole('button', { name: `Use template ${name}` }).click();
  await expect(page.getByRole('button', { name: 'Rename design' })).toHaveText(name);
}

/**
 * Waits until the editor's autosave has stored the latest change: first the pending state (the
 * autosave waits 800 ms after an edit), then "saved". Call it right after making an edit.
 */
export async function waitForSaved(page: Page): Promise<void> {
  await expect(page.getByText(/· (unsaved changes|saving…)$/)).toBeVisible();
  await expect(page.getByText(/· saved$/)).toBeVisible();
}
