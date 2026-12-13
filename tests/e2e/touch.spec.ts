import { expect, openTemplate, test } from './support/app';

// Chromium emulation cannot synthesize a real page pinch zoom, which is why these tests check the
// settings that block it instead of pinching.
test.describe('phone touch behaviour', () => {
  test.use({ viewport: { width: 375, height: 812 }, hasTouch: true, isMobile: true });

  test('the viewport meta blocks page zoom and resizes with the keyboard', async ({ page }) => {
    await page.goto('/inkless-studio/');
    const content = await page.locator('meta[name="viewport"]').getAttribute('content');
    expect(content).toContain('maximum-scale=1');
    expect(content).toContain('interactive-widget=resizes-content');
  });

  test('the page allows only panning and no overscroll, the canvas handles touch itself', async ({
    page,
  }) => {
    await openTemplate(page, 'Freezer label');
    const styles = await page.evaluate(() => {
      const read = (element: Element) => {
        const style = getComputedStyle(element);
        return { touchAction: style.touchAction, overscrollBehaviorY: style.overscrollBehaviorY };
      };
      return {
        html: read(document.documentElement),
        body: read(document.body),
      };
    });
    const expected = { touchAction: 'pan-x pan-y', overscrollBehaviorY: 'none' };
    expect(styles.html).toEqual(expected);
    expect(styles.body).toEqual(expected);

    const canvasTouchAction = await page
      .locator('[data-testid="editor-canvas"]')
      .evaluate((element) => getComputedStyle(element).touchAction);
    expect(canvasTouchAction).toBe('none');
  });

  test('a gesturestart event is cancelled', async ({ page }) => {
    await page.goto('/inkless-studio/');
    const prevented = await page.evaluate(() => {
      const event = new Event('gesturestart', { cancelable: true });
      document.dispatchEvent(event);
      return event.defaultPrevented;
    });
    expect(prevented).toBe(true);
  });
});
