import { screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import { FONT_CATALOGUE } from '../../../fonts/catalogue';
import { renderWithProviders } from '../../../test/renderWithProviders';
import { FontPicker } from './FontPicker';

vi.mock('../../../fonts/load', () => ({ ensureFontsLoaded: () => Promise.resolve() }));

function setup(current = 'Inter Variable') {
  const onPick = vi.fn<(family: string) => void>();
  const onClose = vi.fn<() => void>();
  renderWithProviders(<FontPicker opened current={current} onPick={onPick} onClose={onClose} />);
  return { onPick, onClose };
}

describe('FontPicker', () => {
  it('shows the best fonts for thermal paper first, then the categories', () => {
    setup();
    const headings = screen.getAllByRole('heading', { level: 3 }).map((h) => h.textContent);
    expect(headings.slice(0, 3)).toEqual(['Best on thermal paper', 'Sans', 'Serif']);
    const best = screen.getByRole('region', { name: 'Best on thermal paper' });
    expect(within(best).getAllByRole('button')[0]).toHaveTextContent('Inter');
  });

  it('highlights the current font', () => {
    setup('Lobster');
    expect(screen.getByRole('button', { name: /Lobster/ })).toHaveAttribute('aria-pressed', 'true');
    for (const rubik of screen.getAllByRole('button', { name: /Rubik/ })) {
      expect(rubik).toHaveAttribute('aria-pressed', 'false');
    }
  });

  it('searches by name and by category', async () => {
    setup();
    expect(screen.getByLabelText('Search fonts')).toHaveAttribute(
      'placeholder',
      `Search ${String(FONT_CATALOGUE.length)} fonts`,
    );
    await userEvent.type(screen.getByLabelText('Search fonts'), 'lobster');
    expect(screen.getAllByRole('button', { name: /Lobster/ })).toHaveLength(1);
    expect(screen.queryAllByRole('button', { name: /Rubik/ })).toHaveLength(0);
    expect(
      screen.queryByRole('heading', { name: 'Best on thermal paper' }),
    ).not.toBeInTheDocument();
    await userEvent.type(screen.getByLabelText('Search fonts'), 'zzz');
    expect(screen.getByText('No fonts match.')).toBeInTheDocument();
  });

  it('filters by category chip', async () => {
    setup();
    await userEvent.click(screen.getByRole('button', { name: 'Pixel' }));
    expect(screen.getAllByRole('heading', { level: 3 }).map((h) => h.textContent)).toEqual([
      'Pixel',
    ]);
    expect(screen.getByRole('button', { name: /Silkscreen/ })).toBeInTheDocument();
  });

  it('picks a font on click', async () => {
    const { onPick } = setup();
    await userEvent.type(screen.getByLabelText('Search fonts'), 'lobster');
    await userEvent.click(screen.getByRole('button', { name: /Lobster/ }));
    expect(onPick).toHaveBeenCalledWith('Lobster');
  });

  it('shows a tip for fonts that need care', () => {
    setup();
    const [pacifico] = screen.getAllByRole('button', { name: /Pacifico/ });
    expect(pacifico).toBeDefined();
    expect(pacifico).toHaveTextContent('headlines only');
  });
});
