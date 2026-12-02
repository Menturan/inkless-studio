import { screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it } from 'vitest';
import { renderScreen, setUpScreenTest } from '../testUtils';
import { availablePuzzles } from './availablePuzzles';
import { PuzzlesPage } from './PuzzlesPage';

setUpScreenTest();

describe('PuzzlesPage', () => {
  it('counts the puzzles that can be printed and offers the group chips', () => {
    renderScreen(<PuzzlesPage />);
    expect(screen.getByText(`${String(availablePuzzles().length)} to print`)).toBeInTheDocument();
    for (const name of ['All', 'Classic', 'Logic', 'Kids', 'Two players']) {
      expect(screen.getByRole('radio', { name })).toBeInTheDocument();
    }
    expect(screen.getByRole('link', { name: 'Back to Home' })).toBeInTheDocument();
  });

  it('lists a card per puzzle under its group, linking to the puzzle', () => {
    renderScreen(<PuzzlesPage />);
    const card = screen.getByRole('link', { name: /^Sudoku/ });
    expect(card).toHaveAttribute('href', '/puzzles/sudoku');
    expect(card).toHaveTextContent('Easy to expert, 9 × 9');
    expect(screen.getByRole('region', { name: 'Classic' })).toContainElement(card);
  });

  it('filters by group and hides groups without puzzles', async () => {
    const user = userEvent.setup();
    renderScreen(<PuzzlesPage />);
    await user.click(screen.getByRole('radio', { name: 'Logic' }));
    expect(screen.queryByRole('link', { name: /^Sudoku/ })).not.toBeInTheDocument();
    expect(screen.queryByRole('region', { name: 'Classic' })).not.toBeInTheDocument();
    await user.click(screen.getByRole('radio', { name: 'Classic' }));
    expect(screen.getByRole('link', { name: /^Sudoku/ })).toBeInTheDocument();
  });
});
