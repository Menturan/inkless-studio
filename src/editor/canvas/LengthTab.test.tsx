import { screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import { renderWithProviders } from '../../test/renderWithProviders';
import { LengthTab } from './LengthTab';

const viewport = { scale: 0.5, x: 20, y: 40 };

describe('LengthTab', () => {
  it('sits centred below the end of a strip and shows its length', () => {
    renderWithProviders(
      <LengthTab
        kind="strip"
        page={{ width: 384, height: 960 }}
        viewport={viewport}
        onOpen={vi.fn()}
      />,
    );
    const tab = screen.getByRole('button', { name: 'Length 120 mm, change' });
    expect(tab).toHaveTextContent('120 mm');
    // Centre x = 20 + 192 * 0.5; top = 40 + 960 * 0.5 + 10.
    expect(tab.style.left).toBe('116px');
    expect(tab.style.top).toBe('530px');
    expect(tab.style.transform).toBe('translateX(-50%)');
  });

  it('sits below the right end of a banner', () => {
    renderWithProviders(
      <LengthTab
        kind="banner"
        page={{ width: 2400, height: 384 }}
        viewport={viewport}
        onOpen={vi.fn()}
      />,
    );
    const tab = screen.getByRole('button', { name: 'Length 300 mm, change' });
    expect(tab.style.left).toBe('1220px');
    expect(tab.style.top).toBe('242px');
    expect(tab.style.transform).toBe('translateX(-100%)');
  });

  it('sits below the paper edge under a banner', () => {
    renderWithProviders(
      <LengthTab
        kind="banner"
        page={{ width: 2400, height: 384 }}
        viewport={viewport}
        belowDots={36}
        onOpen={vi.fn()}
      />,
    );
    // top = 40 + (384 + 36) * 0.5 + 10.
    expect(screen.getByRole('button', { name: 'Length 300 mm, change' }).style.top).toBe('260px');
  });

  it('opens the page settings', async () => {
    const onOpen = vi.fn();
    renderWithProviders(
      <LengthTab
        kind="strip"
        page={{ width: 384, height: 480 }}
        viewport={viewport}
        onOpen={onOpen}
      />,
    );
    await userEvent.click(screen.getByRole('button', { name: 'Length 60 mm, change' }));
    expect(onOpen).toHaveBeenCalledTimes(1);
  });
});
