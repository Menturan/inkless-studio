import { fireEvent, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import { renderWithProviders } from '../../test/renderWithProviders';
import { ToolBar } from './ToolBar';
import type { ToolActions } from './useToolActions';

function fakeActions(): ToolActions {
  return {
    addText: vi.fn(),
    addQr: vi.fn(),
    addShape: vi.fn(),
    addLine: vi.fn(),
    addImage: vi.fn(() => Promise.resolve()),
    addSymbol: vi.fn(),
    insertEmoji: vi.fn(),
  };
}

describe('ToolBar', () => {
  it.each(['bar', 'grid'] as const)('Image opens the file picker (%s)', async (variant) => {
    const pick = vi.spyOn(HTMLInputElement.prototype, 'click').mockImplementation(() => undefined);
    renderWithProviders(
      <ToolBar
        actions={fakeActions()}
        activeType={undefined}
        variant={variant}
        onSymbol={vi.fn()}
      />,
    );
    await userEvent.click(screen.getByRole('button', { name: 'Image' }));
    expect(pick).toHaveBeenCalledTimes(1);
  });

  it('adds the picked image', () => {
    const actions = fakeActions();
    const { container } = renderWithProviders(
      <ToolBar actions={actions} activeType={undefined} variant="bar" onSymbol={vi.fn()} />,
    );
    const input = container.ownerDocument.querySelector<HTMLInputElement>('input[type="file"]');
    expect(input).not.toBeNull();
    const file = new File(['x'], 'photo.png', { type: 'image/png' });
    if (input) fireEvent.change(input, { target: { files: [file] } });
    expect(actions.addImage).toHaveBeenCalledWith(file);
  });

  it('runs the other tools', async () => {
    const actions = fakeActions();
    const onSymbol = vi.fn();
    renderWithProviders(
      <ToolBar actions={actions} activeType={undefined} variant="grid" onSymbol={onSymbol} />,
    );
    await userEvent.click(screen.getByRole('button', { name: 'Text' }));
    await userEvent.click(screen.getByRole('button', { name: 'QR' }));
    await userEvent.click(screen.getByRole('button', { name: 'Shape' }));
    await userEvent.click(screen.getByRole('button', { name: 'Line' }));
    await userEvent.click(screen.getByRole('button', { name: 'Symbol' }));
    expect(onSymbol).toHaveBeenCalledTimes(1);
    expect(actions.addText).toHaveBeenCalledTimes(1);
    expect(actions.addQr).toHaveBeenCalledTimes(1);
    expect(actions.addShape).toHaveBeenCalledTimes(1);
    expect(actions.addLine).toHaveBeenCalledTimes(1);
  });
});

describe('ToolBar layout', () => {
  it('shows the Symbol tool between Image and QR, and the Layers button on the bar only', () => {
    renderWithProviders(
      <ToolBar
        actions={fakeActions()}
        activeType="symbol"
        variant="bar"
        onSymbol={vi.fn()}
        onLayers={vi.fn()}
      />,
    );
    const names = screen.getAllByRole('button').map((button) => button.getAttribute('aria-label'));
    expect(names).toEqual(['Text', 'Image', 'Symbol', 'QR', 'Shape', 'Line', 'Layers']);
  });
});
