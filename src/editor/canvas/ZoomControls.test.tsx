import { screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import { renderWithProviders } from '../../test/renderWithProviders';
import { ZoomControls } from './ZoomControls';

function renderControls(actualSize: boolean) {
  const onActualSize = vi.fn<() => void>();
  renderWithProviders(
    <ZoomControls
      zoom={0.68}
      actualSize={actualSize}
      onZoomIn={vi.fn()}
      onZoomOut={vi.fn()}
      onFit={vi.fn()}
      onActualSize={onActualSize}
    />,
  );
  return onActualSize;
}

describe('ZoomControls', () => {
  it('shows the zoom as a percentage and offers actual size', async () => {
    const onActualSize = renderControls(false);
    expect(screen.getByLabelText('Zoom level')).toHaveTextContent('68%');
    const button = screen.getByRole('button', { name: 'Actual size' });
    expect(button).toHaveAttribute('aria-pressed', 'false');
    await userEvent.click(button);
    expect(onActualSize).toHaveBeenCalledTimes(1);
  });

  it('shows 1:1 while the page is at its real size', () => {
    renderControls(true);
    expect(screen.getByLabelText('Zoom level')).toHaveTextContent('1:1');
    expect(screen.getByRole('button', { name: 'Actual size' })).toHaveAttribute(
      'aria-pressed',
      'true',
    );
  });
});
