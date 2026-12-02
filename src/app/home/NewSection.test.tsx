import { screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import { renderScreen } from '../testUtils';
import { NewSection } from './NewSection';

function setUp() {
  const handlers = {
    onStrip: vi.fn(),
    onLabel: vi.fn(),
    onBanner: vi.fn(),
    onPhoto: vi.fn(),
    onPuzzles: vi.fn(),
  };
  renderScreen(<NewSection {...handlers} />);
  return handlers;
}

describe('NewSection', () => {
  it('offers the three formats, Photo and Puzzles as buttons with hints', () => {
    setUp();
    expect(screen.getByRole('button', { name: 'Strip Any length' })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Label Stickers & tags' })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Banner Text along strip' })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Photo From a picture' })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Puzzles 19 games' })).toBeInTheDocument();
  });

  it('calls the matching handler for each button', async () => {
    const user = userEvent.setup();
    const handlers = setUp();
    await user.click(screen.getByRole('button', { name: /^Puzzles/ }));
    await user.click(screen.getByRole('button', { name: /^Photo/ }));
    expect(handlers.onPuzzles).toHaveBeenCalledTimes(1);
    expect(handlers.onPhoto).toHaveBeenCalledTimes(1);
    expect(handlers.onStrip).not.toHaveBeenCalled();
  });
});
