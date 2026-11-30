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
  };
}

describe('ToolBar', () => {
  it.each(['bar', 'grid'] as const)('Image opens the file picker (%s)', async (variant) => {
    const pick = vi.spyOn(HTMLInputElement.prototype, 'click').mockImplementation(() => undefined);
    renderWithProviders(
      <ToolBar actions={fakeActions()} activeType={undefined} variant={variant} />,
    );
    await userEvent.click(screen.getByRole('button', { name: 'Image' }));
    expect(pick).toHaveBeenCalledTimes(1);
  });

  it('adds the picked image', () => {
    const actions = fakeActions();
    const { container } = renderWithProviders(
      <ToolBar actions={actions} activeType={undefined} variant="bar" />,
    );
    const input = container.ownerDocument.querySelector<HTMLInputElement>('input[type="file"]');
    expect(input).not.toBeNull();
    const file = new File(['x'], 'photo.png', { type: 'image/png' });
    if (input) fireEvent.change(input, { target: { files: [file] } });
    expect(actions.addImage).toHaveBeenCalledWith(file);
  });

  it('runs the other tools', async () => {
    const actions = fakeActions();
    renderWithProviders(<ToolBar actions={actions} activeType={undefined} variant="grid" />);
    await userEvent.click(screen.getByRole('button', { name: 'Text' }));
    await userEvent.click(screen.getByRole('button', { name: 'QR' }));
    await userEvent.click(screen.getByRole('button', { name: 'Shape' }));
    await userEvent.click(screen.getByRole('button', { name: 'Line' }));
    expect(actions.addText).toHaveBeenCalledTimes(1);
    expect(actions.addQr).toHaveBeenCalledTimes(1);
    expect(actions.addShape).toHaveBeenCalledTimes(1);
    expect(actions.addLine).toHaveBeenCalledTimes(1);
  });
});
