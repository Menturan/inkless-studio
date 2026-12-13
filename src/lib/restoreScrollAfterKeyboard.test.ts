import { describe, expect, it, vi } from 'vitest';
import {
  installScrollRestoreAfterKeyboard,
  type KeyboardScrollWindow,
} from './restoreScrollAfterKeyboard';

class FakeVisualViewport extends EventTarget {
  height = 800;
}

function setup() {
  const viewport = new FakeVisualViewport();
  const scrollTo = vi.fn();
  const win = {
    innerHeight: 800,
    scrollX: 0,
    scrollY: 0,
    scrollTo,
    visualViewport: viewport,
  };
  const typed: KeyboardScrollWindow = {
    get innerHeight() {
      return win.innerHeight;
    },
    get scrollX() {
      return win.scrollX;
    },
    get scrollY() {
      return win.scrollY;
    },
    scrollTo,
    visualViewport: viewport,
  };
  const resize = (height: number): void => {
    viewport.height = height;
    viewport.dispatchEvent(new Event('resize'));
  };
  return { win, typed, scrollTo, resize };
}

describe('installScrollRestoreAfterKeyboard', () => {
  it('restores the scroll position from before the keyboard opened', () => {
    const { win, typed, scrollTo, resize } = setup();
    win.scrollX = 5;
    win.scrollY = 40;
    installScrollRestoreAfterKeyboard(typed);
    resize(400);
    win.scrollX = 0;
    win.scrollY = 300;
    resize(800);
    expect(scrollTo).toHaveBeenCalledExactlyOnceWith(5, 40);
  });

  it('does nothing when the scroll position did not change', () => {
    const { win, typed, scrollTo, resize } = setup();
    win.scrollY = 40;
    installScrollRestoreAfterKeyboard(typed);
    resize(400);
    resize(800);
    expect(scrollTo).not.toHaveBeenCalled();
  });

  it('does nothing for a resize while the keyboard is closed', () => {
    const { win, typed, scrollTo, resize } = setup();
    installScrollRestoreAfterKeyboard(typed);
    win.scrollY = 200;
    resize(700);
    resize(800);
    expect(scrollTo).not.toHaveBeenCalled();
  });

  it('is a no-op without a visual viewport', () => {
    const scrollTo = vi.fn();
    const remove = installScrollRestoreAfterKeyboard({
      innerHeight: 800,
      scrollX: 0,
      scrollY: 0,
      scrollTo,
      visualViewport: null,
    });
    expect(() => {
      remove();
    }).not.toThrow();
    expect(scrollTo).not.toHaveBeenCalled();
  });
});
