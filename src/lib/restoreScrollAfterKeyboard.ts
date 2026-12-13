/** The part of `Window` the scroll restore needs. */
export type KeyboardScrollWindow = Pick<
  Window,
  'innerHeight' | 'scrollX' | 'scrollY' | 'scrollTo'
> & {
  visualViewport: Pick<
    VisualViewport,
    'height' | 'addEventListener' | 'removeEventListener'
  > | null;
};

/**
 * The on-screen keyboard counts as open when the visual viewport is shorter than this share of the
 * layout viewport. Where the layout viewport shrinks with the keyboard (Android with
 * `interactive-widget=resizes-content`) the ratio stays near 1, so nothing happens there.
 */
const KEYBOARD_OPEN_HEIGHT_RATIO = 0.8;

/**
 * iOS scrolls the page to show a focused field and can leave it scrolled after the keyboard
 * closes. Remembers the scroll position when the keyboard opens and restores it when the keyboard
 * closes, only if the page was scrolled meanwhile. Returns a function that removes the listener.
 */
export function installScrollRestoreAfterKeyboard(win: KeyboardScrollWindow = window): () => void {
  const viewport = win.visualViewport;
  if (viewport === null) return () => undefined;

  const isKeyboardOpen = (): boolean =>
    viewport.height < win.innerHeight * KEYBOARD_OPEN_HEIGHT_RATIO;

  let open = isKeyboardOpen();
  let rememberedX = win.scrollX;
  let rememberedY = win.scrollY;

  const onResize = (): void => {
    const nowOpen = isKeyboardOpen();
    if (nowOpen === open) return;
    open = nowOpen;
    if (nowOpen) {
      rememberedX = win.scrollX;
      rememberedY = win.scrollY;
    } else if (win.scrollX !== rememberedX || win.scrollY !== rememberedY) {
      win.scrollTo(rememberedX, rememberedY);
    }
  };

  viewport.addEventListener('resize', onResize);
  return () => {
    viewport.removeEventListener('resize', onResize);
  };
}
