import { describe, expect, it } from 'vitest';
import { installPageZoomBlock } from './preventPageZoom';

describe('installPageZoomBlock', () => {
  it.each(['gesturestart', 'gesturechange'])('cancels %s', (type) => {
    const remove = installPageZoomBlock(document);
    const event = new Event(type, { cancelable: true });
    document.dispatchEvent(event);
    expect(event.defaultPrevented).toBe(true);
    remove();
  });

  it('stops cancelling after cleanup', () => {
    installPageZoomBlock(document)();
    const event = new Event('gesturestart', { cancelable: true });
    document.dispatchEvent(event);
    expect(event.defaultPrevented).toBe(false);
  });

  it('lets listeners on a descendant receive the event', () => {
    const remove = installPageZoomBlock(document);
    const child = document.createElement('div');
    document.body.append(child);
    let received = false;
    child.addEventListener('gesturestart', () => {
      received = true;
    });
    child.dispatchEvent(new Event('gesturestart', { bubbles: true, cancelable: true }));
    expect(received).toBe(true);
    remove();
    child.remove();
  });
});
