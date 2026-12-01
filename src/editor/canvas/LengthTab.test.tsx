import { fireEvent, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import type { ComponentProps } from 'react';
import { beforeAll, describe, expect, it, vi } from 'vitest';
import { renderWithProviders } from '../../test/renderWithProviders';
import { LengthTab } from './LengthTab';

const viewport = { scale: 0.5, x: 20, y: 40 };

function renderTab(props: Partial<ComponentProps<typeof LengthTab>> = {}) {
  const handlers = {
    measureContentEnd: vi.fn<() => number | null>(() => null),
    onLengthChange: vi.fn<(lengthDots: number) => void>(),
    onDragStart: vi.fn<() => void>(),
    onDragEnd: vi.fn<() => void>(),
    onOpen: vi.fn<() => void>(),
  };
  const view = renderWithProviders(
    <LengthTab
      kind="strip"
      page={{ width: 384, height: 960 }}
      viewport={viewport}
      {...handlers}
      {...props}
    />,
  );
  return { ...handlers, ...props, view };
}

function drag(tab: HTMLElement, from: { x: number; y: number }, to: { x: number; y: number }) {
  fireEvent.pointerDown(tab, { pointerId: 1, button: 0, clientX: from.x, clientY: from.y });
  fireEvent.pointerMove(tab, { pointerId: 1, clientX: to.x, clientY: to.y });
  fireEvent.pointerUp(tab, { pointerId: 1, clientX: to.x, clientY: to.y });
  fireEvent.click(tab, { detail: 1 });
}

beforeAll(() => {
  HTMLElement.prototype.setPointerCapture = vi.fn();
});

describe('LengthTab', () => {
  it('sits centred below the end of a strip and shows its length', () => {
    renderTab();
    const tab = screen.getByRole('button', {
      name: 'Length 120 mm. Drag to change, or tap for page settings',
    });
    expect(tab).toHaveTextContent('120 mm');
    // Centre x = 20 + 192 * 0.5; top = 40 + 960 * 0.5 + 10.
    expect(tab.style.left).toBe('116px');
    expect(tab.style.top).toBe('530px');
    expect(tab.style.transform).toBe('translateX(-50%)');
  });

  it('sits below the right end of a banner', () => {
    renderTab({ kind: 'banner', page: { width: 2400, height: 384 } });
    const tab = screen.getByRole('button', { name: /^Length 300 mm/ });
    expect(tab.style.left).toBe('1220px');
    expect(tab.style.top).toBe('242px');
    expect(tab.style.transform).toBe('translateX(-100%)');
  });

  it('sits below the paper edge under a banner', () => {
    renderTab({ kind: 'banner', page: { width: 2400, height: 384 }, belowDots: 36 });
    // top = 40 + (384 + 36) * 0.5 + 10.
    expect(screen.getByRole('button', { name: /^Length 300 mm/ }).style.top).toBe('260px');
  });

  it('opens the page settings on a tap', async () => {
    const { onOpen, onDragStart } = renderTab({ page: { width: 384, height: 480 } });
    await userEvent.click(screen.getByRole('button', { name: /^Length 60 mm/ }));
    expect(onOpen).toHaveBeenCalledTimes(1);
    expect(onDragStart).not.toHaveBeenCalled();
  });

  it('treats a small wobble as a tap', () => {
    const { onOpen, onLengthChange } = renderTab();
    drag(screen.getByRole('button', { name: /^Length/ }), { x: 100, y: 500 }, { x: 100, y: 504 });
    expect(onLengthChange).not.toHaveBeenCalled();
    expect(onOpen).toHaveBeenCalledTimes(1);
  });

  it('drags a strip longer in whole millimetres as one change, without opening the settings', () => {
    const { onOpen, onLengthChange, onDragStart, onDragEnd } = renderTab();
    // 41 px down at 0.5 px per dot = 82 dots = 10.25 mm, so 120 mm becomes 130 mm.
    drag(screen.getByRole('button', { name: /^Length/ }), { x: 100, y: 500 }, { x: 100, y: 541 });
    expect(onDragStart).toHaveBeenCalledTimes(1);
    expect(onLengthChange).toHaveBeenLastCalledWith(1040);
    expect(onDragEnd).toHaveBeenCalledTimes(1);
    expect(onOpen).not.toHaveBeenCalled();
  });

  it('drags a banner sideways and ignores vertical movement', () => {
    const { onLengthChange } = renderTab({ kind: 'banner', page: { width: 2400, height: 384 } });
    drag(screen.getByRole('button', { name: /^Length/ }), { x: 100, y: 100 }, { x: 140, y: 400 });
    expect(onLengthChange).toHaveBeenLastCalledWith(2480);
  });

  it('stops at the end of the content and shows where it is while dragging', () => {
    const { onLengthChange } = renderTab({ measureContentEnd: () => 333 });
    const tab = screen.getByRole('button', { name: /^Length/ });
    fireEvent.pointerDown(tab, { pointerId: 1, button: 0, clientX: 0, clientY: 500 });
    fireEvent.pointerMove(tab, { pointerId: 1, clientX: 0, clientY: 0 });
    expect(onLengthChange).toHaveBeenLastCalledWith(333);
    expect(screen.getByTestId('content-end')).toHaveTextContent('content ends 41.6 mm');
    fireEvent.pointerUp(tab, { pointerId: 1, clientX: 0, clientY: 0 });
    expect(screen.queryByTestId('content-end')).toBeNull();
  });

  it('lets a strip whose content runs past the end grow but not shrink', () => {
    const { onLengthChange } = renderTab({ measureContentEnd: () => 1200 });
    const tab = screen.getByRole('button', { name: /^Length/ });
    drag(tab, { x: 0, y: 500 }, { x: 0, y: 400 });
    expect(onLengthChange).not.toHaveBeenCalled();
  });

  it('changes the length with the arrow keys, by 10 mm with Shift', async () => {
    const { onLengthChange } = renderTab({ measureContentEnd: () => 333 });
    screen.getByRole('button', { name: /^Length/ }).focus();
    await userEvent.keyboard('{ArrowDown}');
    expect(onLengthChange).toHaveBeenLastCalledWith(968);
    await userEvent.keyboard('{Shift>}{ArrowUp}{/Shift}');
    expect(onLengthChange).toHaveBeenLastCalledWith(880);
  });
});
