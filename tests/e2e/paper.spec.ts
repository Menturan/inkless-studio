import { APP_URL, expect, test } from './support/app';

test('a strip shows the paper edges and follows the chosen paper roll', async ({ page }) => {
  await page.goto(APP_URL);
  await page
    .getByRole('link', { name: 'Settings' })
    .or(page.getByRole('button', { name: 'Settings' }))
    .click();
  await page.getByRole('link', { name: 'Add roll' }).click();
  await page.getByRole('textbox', { name: 'Name' }).fill('Roll 56');
  await page.getByRole('radio', { name: 'Continuous' }).check({ force: true });
  const width = page.getByRole('textbox', { name: 'Width (mm)' });
  await width.fill('56');
  await page.getByRole('button', { name: 'Save', exact: true }).click();
  await expect(page.getByText('Roll saved.')).toBeVisible();

  await page.goto(APP_URL);
  await page.getByRole('button', { name: /^Strip/ }).click();
  await expect(page.getByRole('button', { name: 'Back' })).toBeVisible();
  await page.getByRole('button', { name: /^Page settings: Strip/ }).click();

  const paper = page.getByRole('combobox', { name: 'Paper' });
  await expect(paper).toHaveValue('Plain roll 57/58 mm');
  await expect(page.getByText(/4\.5 mm on each side/)).toBeVisible();

  await paper.click();
  await page.getByRole('option', { name: 'Roll 56' }).click();
  await expect(paper).toHaveValue('Roll 56');
  await expect(page.getByText(/4 mm on each side/)).toBeVisible();
});
