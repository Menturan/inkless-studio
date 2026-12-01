import { screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import { renderWithProviders } from '../../test/renderWithProviders';
import { ICONS_PER_PAGE } from './IconsTab';
import { SymbolPicker } from './SymbolPicker';

const SLOW = { timeout: 15_000 };

function setup(withEmoji = true) {
  const onPickIcon = vi.fn();
  const onPickEmoji = vi.fn();
  renderWithProviders(
    <SymbolPicker
      opened
      variant="sheet"
      onClose={vi.fn()}
      onPickIcon={onPickIcon}
      onPickEmoji={withEmoji ? onPickEmoji : undefined}
    />,
  );
  return { onPickIcon, onPickEmoji };
}

describe('SymbolPicker', () => {
  it('shows at most one page of icons and adds more on request', async () => {
    setup();
    const dialog = await screen.findByRole('dialog');
    await within(dialog).findByRole('button', { name: 'Show more' }, SLOW);
    const grid = () =>
      within(dialog)
        .getAllByRole('button')
        .filter(
          (button) => button.title !== '' && button.getAttribute('aria-label') === button.title,
        );
    expect(grid()).toHaveLength(ICONS_PER_PAGE);
    await userEvent.click(within(dialog).getByRole('button', { name: 'Show more' }));
    expect(grid()).toHaveLength(2 * ICONS_PER_PAGE);
  }, 30_000);

  it('finds an icon by its name and hands over a drawing when it is clicked', async () => {
    const { onPickIcon } = setup();
    await userEvent.type(await screen.findByRole('textbox', { name: 'Search icons' }), 'box');
    const box = await screen.findByRole('button', { name: 'Box' }, SLOW);
    await vi.waitFor(() => {
      expect(box).toBeEnabled();
    }, SLOW);
    await userEvent.click(box);
    expect(onPickIcon).toHaveBeenCalledTimes(1);
    const drawing: unknown = onPickIcon.mock.calls[0]?.[0];
    expect(drawing).toMatchObject({
      source: 'tabler:box',
      label: 'Box',
      viewBox: 24,
      mode: 'stroke',
    });
  }, 30_000);

  it('switches to filled icons', async () => {
    const { onPickIcon } = setup();
    await userEvent.type(await screen.findByRole('textbox', { name: 'Search icons' }), 'heart');
    await userEvent.click(screen.getByRole('switch', { name: 'Filled' }));
    const heart = await screen.findByRole('button', { name: 'Heart' }, SLOW);
    await vi.waitFor(() => {
      expect(heart).toBeEnabled();
    }, SLOW);
    await userEvent.click(heart);
    expect(onPickIcon.mock.calls[0]?.[0]).toMatchObject({
      source: 'tabler-filled:heart',
      mode: 'fill',
    });
  }, 30_000);

  it('narrows by category chip and says when nothing matches', async () => {
    setup();
    await userEvent.click(await screen.findByRole('button', { name: 'Weather' }));
    await userEvent.type(screen.getByRole('textbox', { name: 'Search icons' }), 'snowflake');
    expect(await screen.findByRole('button', { name: 'Snowflake' }, SLOW)).toBeVisible();
    await userEvent.clear(screen.getByRole('textbox', { name: 'Search icons' }));
    await userEvent.type(screen.getByRole('textbox', { name: 'Search icons' }), 'zzzzzz');
    expect(await screen.findByText('No icons match.')).toBeVisible();
  }, 30_000);

  it('picks an emoji from the Emoji tab', async () => {
    const { onPickEmoji } = setup();
    await userEvent.click(await screen.findByRole('radio', { name: 'Emoji' }));
    await userEvent.type(await screen.findByRole('textbox', { name: 'Search emoji' }), 'fire');
    const fire = await screen.findByRole('button', { name: 'fire' }, SLOW);
    await userEvent.click(fire);
    expect(onPickEmoji).toHaveBeenCalledWith('🔥');
  }, 30_000);

  it('has no Emoji tab when only the drawing is being changed', async () => {
    setup(false);
    await screen.findByRole('textbox', { name: 'Search icons' });
    expect(screen.queryByRole('radio', { name: 'Emoji' })).toBeNull();
  });
});
