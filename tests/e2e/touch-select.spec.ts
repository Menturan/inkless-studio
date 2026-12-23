import type { Page } from '@playwright/test';
import { APP_URL, expect, test } from './support/app';
import { checkerboardPng } from './support/png';

test.use({ viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true });

interface Point {
  x: number;
  y: number;
}

/** Real touch events: `mouse` does not reach the canvas' touch handling. */
async function touchscreen(page: Page) {
  const session = await page.context().newCDPSession(page);
  const send = (type: 'touchStart' | 'touchMove' | 'touchEnd', points: Point[]) =>
    session.send('Input.dispatchTouchEvent', {
      type,
      touchPoints: points.map((point, id) => ({ ...point, id })),
    });
  return {
    down: (...points: Point[]) => send('touchStart', points),
    move: (...points: Point[]) => send('touchMove', points),
    up: () => send('touchEnd', []),
    tap: async (point: Point) => {
      await send('touchStart', [point]);
      await send('touchEnd', []);
    },
  };
}

/** The zoom and the only element's centre on screen and position in dots, from Konva's stage. */
async function canvasState(page: Page) {
  return page.getByTestId('editor-canvas').evaluate((container) => {
    interface Node {
      id: () => string;
      x: () => number;
      y: () => number;
      scaleX: () => number;
      getClientRect: () => { x: number; y: number; width: number; height: number };
      getChildren: () => Node[];
    }
    const { Konva } = window as unknown as { Konva: { stages: { getLayers: () => Node[] }[] } };
    const world = Konva.stages[0]?.getLayers()[0]?.getChildren()[0];
    const element = world?.getChildren().find((node) => node.id() !== '');
    if (world === undefined || element === undefined) throw new Error('No element on the canvas');
    const rect = element.getClientRect();
    const bounds = container.getBoundingClientRect();
    return {
      scale: world.scaleX(),
      height: bounds.height,
      centre: {
        x: bounds.x + rect.x + rect.width / 2,
        y: bounds.y + rect.y + rect.height / 2,
      },
      dots: { x: element.x(), y: element.y() },
    };
  });
}

/** A new strip with one element, the properties closed again. */
async function stripWith(page: Page, tool: 'Shape' | 'Text') {
  await page.goto(APP_URL);
  await page.getByRole('button', { name: /^Strip/ }).click();
  await page.getByRole('button', { name: tool, exact: true }).click();
  // Something new opens its properties at once.
  await expect(properties(page)).toBeVisible();
  await page.getByRole('button', { name: 'Close panel' }).click();
  await expect(properties(page)).toBeHidden();
  await expect(bar(page)).toBeVisible();
  // The canvas has its full height again and the page is fitted to it.
  await expect.poll(async () => (await canvasState(page)).height).toBeGreaterThan(500);
}

const properties = (page: Page) => page.getByRole('region', { name: 'Properties' });
const bar = (page: Page) => page.getByRole('group', { name: 'Selected element' });

test('dragging moves an element without opening its properties', async ({ page }) => {
  await stripWith(page, 'Shape');
  const touch = await touchscreen(page);
  await touch.tap({ x: 25, y: 200 });
  await expect(bar(page)).toBeHidden();

  const before = await canvasState(page);
  const { x, y } = before.centre;
  await touch.down({ x, y });
  await expect(bar(page)).toBeHidden();
  for (let step = 1; step <= 10; step++) await touch.move({ x, y: y + step * 6 });
  await expect(properties(page)).toBeHidden();
  expect((await canvasState(page)).height).toBe(before.height);
  await touch.up();

  await expect(bar(page)).toBeVisible();
  await expect(properties(page)).toBeHidden();
  const after = await canvasState(page);
  // 60 px under the finger; snapping may add a few pixels.
  expect(Math.abs((after.dots.y - before.dots.y) * before.scale - 60)).toBeLessThan(8);
});

test('a tap selects, Edit opens the properties, a tap outside only deselects', async ({ page }) => {
  await stripWith(page, 'Shape');
  const touch = await touchscreen(page);
  await touch.tap({ x: 25, y: 200 });
  await expect(bar(page)).toBeHidden();
  await expect(properties(page)).toBeHidden();

  await touch.tap((await canvasState(page)).centre);
  await expect(bar(page)).toBeVisible();
  await expect(properties(page)).toBeHidden();
  await bar(page).getByRole('button', { name: 'Edit' }).tap();
  await expect(properties(page).getByRole('heading', { name: 'Shape' })).toBeVisible();
  await expect(bar(page)).toBeHidden();

  await touch.tap({ x: 25, y: 200 });
  await expect(properties(page)).toBeHidden();
  // With nothing selected a tap on empty canvas opens the page settings. The tap must not go
  // through to the sheet that appears under the finger (at this height, to a field).
  await page.evaluate(() => {
    window.addEventListener(
      'click',
      () => {
        document.body.dataset.clicked = 'true';
      },
      { capture: true },
    );
  });
  await touch.tap({ x: 25, y: 600 });
  await expect(properties(page).getByRole('heading', { name: 'Page' })).toBeVisible();
  // A click would come within 300 ms; the test clock is fixed, so wait in real time.
  await page.waitForTimeout(400);
  await expect(page.locator('body')).not.toHaveAttribute('data-clicked');
  await expect(page.locator('input:focus, textarea:focus')).toHaveCount(0);

  // A field that has the focus loses it when the canvas is tapped.
  await properties(page).getByRole('textbox', { name: 'Name' }).focus();
  await touch.tap({ x: 25, y: 200 });
  await expect(page.locator('input:focus')).toHaveCount(0);
});

test('Copy and Delete in the bar act on the selected element', async ({ page }) => {
  await stripWith(page, 'Shape');
  const layers = () =>
    page.getByTestId('editor-canvas').evaluate(() => {
      const { Konva } = window as unknown as {
        Konva: {
          stages: { find: (match: (node: { id: () => string }) => boolean) => unknown[] }[];
        };
      };
      return Konva.stages[0]?.find((node) => node.id() !== '').length;
    });
  await bar(page).getByRole('button', { name: 'Copy' }).tap();
  await expect.poll(layers).toBe(2);
  await expect(properties(page)).toBeHidden();
  await bar(page).getByRole('button', { name: 'Delete' }).tap();
  await expect(bar(page)).toBeHidden();
  await expect.poll(layers).toBe(1);
});

test('the page holds still when touching an element closes the page settings', async ({ page }) => {
  await stripWith(page, 'Shape');
  const touch = await touchscreen(page);
  // Up, so the zoom controls do not cover it once the page settings are open.
  const { x, y } = (await canvasState(page)).centre;
  await touch.down({ x, y });
  for (let step = 1; step <= 5; step++) await touch.move({ x, y: y - step * 26 });
  await touch.up();
  await touch.tap({ x: 25, y: 200 });
  await expect(bar(page)).toBeHidden();
  await touch.tap({ x: 25, y: 200 });
  await expect(properties(page)).toBeVisible();
  await expect.poll(async () => (await canvasState(page)).height).toBeLessThan(400);

  const before = await canvasState(page);
  await touch.down(before.centre);
  await expect(properties(page)).toBeHidden();
  const during = await canvasState(page);
  expect(during.height).toBeGreaterThan(before.height);
  expect(during.centre).toEqual(before.centre);
  await touch.up();
  await expect(bar(page)).toBeVisible();
});

test('a pinch that starts on an element zooms and does not move it', async ({ page }) => {
  await stripWith(page, 'Shape');
  const touch = await touchscreen(page);
  const before = await canvasState(page);
  const { x, y } = before.centre;
  await touch.down({ x, y });
  await touch.move({ x, y: y - 10 });
  await touch.down({ x, y: y - 10 }, { x, y: y + 100 });
  for (let step = 1; step <= 8; step++) {
    await touch.move({ x, y: y - 10 - step * 6 }, { x, y: y + 100 + step * 6 });
  }
  await touch.up();
  await expect(bar(page)).toBeVisible();
  const after = await canvasState(page);
  expect(after.scale).toBeGreaterThan(before.scale * 1.2);
  expect(after.dots).toEqual(before.dots);
});

test('a double tap on a text opens its properties with the text ready to type', async ({
  page,
}) => {
  await stripWith(page, 'Text');
  const touch = await touchscreen(page);
  const { centre } = await canvasState(page);
  await touch.tap(centre);
  await touch.tap(centre);
  await expect(properties(page).getByRole('heading', { name: 'Text' })).toBeVisible();
  await expect(properties(page).locator('textarea').first()).toBeFocused();
});

test('a new image opens its properties', async ({ page }) => {
  await page.goto(APP_URL);
  await page.getByRole('button', { name: /^Strip/ }).click();
  const chooser = page.waitForEvent('filechooser');
  await page.getByRole('button', { name: 'Image', exact: true }).click();
  await (
    await chooser
  ).setFiles({ name: 'checkerboard.png', mimeType: 'image/png', buffer: checkerboardPng() });
  await expect(properties(page).getByRole('heading', { name: 'Image' })).toBeVisible();
});
