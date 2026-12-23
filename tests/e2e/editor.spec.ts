import type { Locator } from '@playwright/test';
import { expect, openTemplate, test, waitForSaved } from './support/app';

test('a template can be edited, is saved and survives a reload', async ({ page }) => {
  await openTemplate(page, 'Freezer label');

  await page.getByRole('button', { name: 'Select Product name' }).click();
  const text = page.getByRole('textbox', { name: 'Text', exact: true });
  await expect(text).toHaveValue('Lasagna');
  await text.fill('Meatballs');
  await waitForSaved(page);

  await page.reload();
  await page.getByRole('button', { name: 'Select Product name' }).click();
  await expect(page.getByRole('textbox', { name: 'Text', exact: true })).toHaveValue('Meatballs');
});

test('undo restores a changed text and redo applies it again', async ({ page }) => {
  await openTemplate(page, 'Freezer label');
  await page.getByRole('button', { name: 'Select Product name' }).click();
  const text = page.getByRole('textbox', { name: 'Text', exact: true });
  await text.fill('Soup');
  // A text edit is one undo step once the field loses focus.
  await page.getByRole('heading', { name: 'Text' }).click();
  await expect(page.getByRole('button', { name: 'Undo' })).toBeEnabled();

  await page.getByRole('button', { name: 'Undo' }).click();
  await expect(text).toHaveValue('Lasagna');

  await page.getByRole('button', { name: 'Redo' }).click();
  await expect(text).toHaveValue('Soup');
});

test('a QR code gets a scannability verdict and can change its dot style', async ({ page }) => {
  await page.goto('/inkless-studio/');
  await page.getByRole('button', { name: /^Strip/ }).click();
  await expect(page.getByRole('button', { name: 'Back' })).toBeVisible();

  await page.getByRole('button', { name: 'QR', exact: true }).click();
  await page.getByLabel('Link').fill('https://example.com/inkless');
  await expect(page.getByRole('status').filter({ hasText: 'Scans at this size' })).toBeVisible();

  const roundDots = page.getByRole('button', { name: 'Round dots' });
  await roundDots.click();
  await expect(roundDots).toHaveAttribute('aria-pressed', 'true');
  await expect(page.getByRole('status').filter({ hasText: 'Scans at this size' })).toBeVisible();
});

test('on a phone the size chip and the length tab open the page settings', async ({ page }) => {
  await page.setViewportSize({ width: 375, height: 812 });
  await page.goto('/inkless-studio/');
  await page.getByRole('button', { name: /^Strip/ }).click();
  await expect(page.getByRole('button', { name: 'Back' })).toBeVisible();

  await page.getByRole('button', { name: /^Page settings: Strip 48 × 60 mm/ }).click();
  const length = page.getByRole('textbox', { name: 'Length (mm)' });
  await length.fill('30');
  await length.press('Enter');
  await page.getByRole('button', { name: 'Close panel' }).click();
  await expect(length).toBeHidden();

  await expect(
    page.getByRole('button', { name: /^Page settings: Strip 48 × 30 mm/ }),
  ).toBeVisible();
  await page.getByRole('button', { name: /^Length 30 mm\. Drag to change/ }).click();
  await expect(page.getByRole('textbox', { name: 'Length (mm)' })).toHaveValue('30');
});

test('dragging the length tab makes a strip longer in one undo step', async ({ page }) => {
  await page.goto('/inkless-studio/');
  await page.getByRole('button', { name: /^Strip/ }).click();
  const tab = page.getByRole('button', { name: /^Length 60 mm\. Drag to change/ });
  const box = await tab.boundingBox();
  if (box === null) throw new Error('The length tab is not visible');
  const x = box.x + box.width / 2;
  const y = box.y + box.height / 2;
  await page.mouse.move(x, y);
  await page.mouse.down();
  await page.mouse.move(x, y + 60, { steps: 6 });
  await page.mouse.up();

  // The length grew in whole millimetres.
  const longer = page.getByRole('button', { name: /^Length \d+ mm\. Drag to change/ });
  const label = (await longer.getAttribute('aria-label')) ?? '';
  const mm = Number(/^Length (\d+) mm/.exec(label)?.[1]);
  expect(mm).toBeGreaterThan(60);
  await expect(
    page.getByRole('button', { name: /^Page settings: Strip 48 × \d+ mm/ }),
  ).toHaveAccessibleName(new RegExp(`Strip 48 × ${String(mm)} mm`));

  await page.getByRole('button', { name: 'Undo' }).click();
  await expect(page.getByRole('button', { name: /^Length 60 mm\. Drag to change/ })).toBeVisible();
  await expect(page.getByRole('button', { name: 'Undo' })).toBeDisabled();
});

test('a text follows a quick drag and the view does not pan with it', async ({ page }) => {
  await page.goto('/inkless-studio/');
  await page.getByRole('button', { name: /^Strip/ }).click();
  await page.getByRole('button', { name: 'Text', exact: true }).click();
  const yField = page.getByRole('textbox', { name: 'Y', exact: true });
  const startY = Number(await yField.inputValue());

  // The text's box on screen and the canvas scale, from Konva's stage.
  const geometry = await page.evaluate(() => {
    const konva = (
      window as unknown as { Konva?: { stages: { find: (s: string) => unknown[] }[] } }
    ).Konva;
    const stage = konva?.stages[0];
    const text = stage
      ?.find('Text')
      .find((node) => (node as { text: () => string }).text() === 'Text') as
      | {
          getClientRect: () => { x: number; y: number; width: number; height: number };
          getAbsoluteScale: () => { y: number };
        }
      | undefined;
    if (text === undefined) return null;
    return { rect: text.getClientRect(), scale: text.getAbsoluteScale().y };
  });
  if (geometry === null) throw new Error('The text node was not found');
  const canvas = await page.getByTestId('editor-canvas').boundingBox();
  if (canvas === null) throw new Error('The canvas is not visible');
  const tabBefore = await page.getByRole('button', { name: /^Length 60 mm/ }).boundingBox();

  // One big move: larger than the text is tall, as a quick finger does.
  const x = canvas.x + geometry.rect.x + geometry.rect.width / 2;
  const y = canvas.y + geometry.rect.y + geometry.rect.height / 2;
  await page.mouse.move(x, y);
  await page.mouse.down();
  await page.mouse.move(x, y + 100);
  await page.mouse.up();

  expect(await page.getByRole('button', { name: /^Length 60 mm/ }).boundingBox()).toEqual(
    tabBefore,
  );
  const expectedMm = 100 / geometry.scale / 8;
  await expect
    .poll(async () => Number(await yField.inputValue()) - startY)
    .toBeCloseTo(expectedMm, 0);
});

test('1:1 asks to match the screen once, then shows the page at actual size', async ({ page }) => {
  await page.goto('/inkless-studio/');
  await page.getByRole('button', { name: /^Strip/ }).click();
  const zoomLevel = page.getByLabel('Zoom level');
  const actual = page.getByRole('button', { name: 'Actual size' });
  await expect(actual).toHaveAttribute('aria-pressed', 'false');

  await actual.click();
  const dialog = page.getByRole('dialog', { name: 'Match your screen' });
  await expect(dialog).toBeVisible();
  await dialog.getByText('Ruler', { exact: true }).click();
  await expect(dialog.getByTestId('ruler-line')).toBeVisible();
  await dialog.getByRole('button', { name: 'Larger' }).click();
  await dialog.getByRole('button', { name: 'Save and show 1:1' }).click();
  await expect(dialog).toBeHidden();
  await expect(zoomLevel).toHaveText('1:1');
  await expect(actual).toHaveAttribute('aria-pressed', 'true');

  // Remembered on this device: after a reload 1:1 goes straight to actual size.
  await page.reload();
  await expect(zoomLevel).not.toHaveText('1:1');
  await page.getByRole('button', { name: 'Actual size' }).click();
  await expect(page.getByRole('dialog', { name: 'Match your screen' })).toBeHidden();
  await expect(zoomLevel).toHaveText('1:1');
  await page.getByRole('button', { name: 'Zoom in' }).click();
  await expect(zoomLevel).toHaveText(/%$/);
});

test.describe('on a touch screen', () => {
  test.use({ hasTouch: true, isMobile: true, viewport: { width: 390, height: 844 } });

  test('the zoom buttons respond to a tap', async ({ page }) => {
    await page.goto('/inkless-studio/');
    await page.getByRole('button', { name: /^Strip/ }).click();
    const zoomLevel = page.getByLabel('Zoom level');
    const before = await zoomLevel.textContent();
    await page.getByRole('button', { name: 'Zoom in' }).tap();
    await expect(zoomLevel).not.toHaveText(before ?? '');
    await page.getByRole('button', { name: 'Actual size' }).tap();
    await expect(page.getByRole('dialog', { name: 'Match your screen' })).toBeVisible();
  });

  test('the match sheet keeps its controls clear of a card held at the bottom', async ({
    page,
  }) => {
    // Narrow enough for the outline to stand upright at the size the sheet starts with.
    const height = 667;
    await page.setViewportSize({ width: 360, height });
    await page.goto('/inkless-studio/');
    await page.getByRole('button', { name: /^Strip/ }).click();
    await page.getByRole('button', { name: 'Actual size' }).tap();
    const dialog = page.getByRole('dialog', { name: 'Match your screen' });
    await expect(dialog).toBeVisible();
    // The sheet slides in from below; measure once it covers the screen.
    await expect.poll(async () => (await dialog.boundingBox())?.y).toBe(0);
    await expect(dialog.getByTestId('card-outline')).toHaveText('53.98 mm');

    const bottomOf = async (locator: Locator) => {
      const box = await locator.boundingBox();
      if (box === null) throw new Error('The element is not visible');
      return box.y + box.height;
    };
    const outline = await dialog.getByTestId('card-outline').boundingBox();
    if (outline === null) throw new Error('The card outline is not visible');
    const save = dialog.getByRole('button', { name: 'Save and show 1:1' });
    // The controls keep their size; only the target area gives up height.
    expect((await save.boundingBox())?.height).toBeGreaterThanOrEqual(40);
    expect(await bottomOf(save)).toBeLessThanOrEqual(outline.y);
    expect(await bottomOf(dialog.getByRole('button', { name: 'Larger' }))).toBeLessThanOrEqual(
      outline.y,
    );
    expect(
      await bottomOf(dialog.getByRole('slider', { name: 'Size on screen' })),
    ).toBeLessThanOrEqual(outline.y);
    // The outline runs off the bottom of the screen.
    expect(outline.y + outline.height).toBeGreaterThanOrEqual(height);

    await dialog.getByText('Ruler', { exact: true }).tap();
    const ruler = await dialog.getByTestId('ruler-line').boundingBox();
    if (ruler === null) throw new Error('The ruler line is not visible');
    expect(ruler.y).toBeGreaterThanOrEqual(await bottomOf(save));
  });
});
