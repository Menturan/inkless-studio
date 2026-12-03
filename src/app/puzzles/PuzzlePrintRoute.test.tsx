import { screen, waitFor } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { makeContent } from '../../storage/testFixtures';
import { renderScreen, setUpScreenTest } from '../testUtils';
import { usePuzzlePrintStore } from './puzzlePrintStore';
import { PuzzlePrintRoute } from './PuzzlePrintRoute';

vi.mock('../print/PrintScreen', () => ({
  PrintScreen: (props: { backTo: string; backLabel: string; design: { name: string } }) => (
    <div>
      print screen for {props.design.name} / {props.backLabel} / {props.backTo}
    </div>
  ),
}));

setUpScreenTest();

const CONTENT = makeContent({ name: 'Sudoku K7Q2' });

beforeEach(() => {
  usePuzzlePrintStore.setState({ pending: null });
});

const PATH = '/puzzles/:kind/print';

describe('PuzzlePrintRoute', () => {
  it('goes back to the puzzle when nothing is waiting to be printed', async () => {
    renderScreen(<PuzzlePrintRoute />, { path: PATH, route: '/puzzles/sudoku/print' });
    await waitFor(() => {
      expect(screen.getByTestId('location')).toHaveTextContent(/^\/puzzles\/sudoku$/);
    });
  });

  it('goes back when the waiting puzzle is another part', async () => {
    usePuzzlePrintStore.setState({ pending: { kind: 'sudoku', part: 'puzzle', content: CONTENT } });
    renderScreen(<PuzzlePrintRoute />, {
      path: PATH,
      route: '/puzzles/sudoku/print?part=answers',
    });
    await waitFor(() => {
      expect(screen.getByTestId('location')).toHaveTextContent(/^\/puzzles\/sudoku$/);
    });
  });

  it('shows the print screen for the waiting puzzle', async () => {
    usePuzzlePrintStore.setState({ pending: { kind: 'sudoku', part: 'puzzle', content: CONTENT } });
    renderScreen(<PuzzlePrintRoute />, { path: PATH, route: '/puzzles/sudoku/print' });
    expect(
      await screen.findByText(
        'print screen for Sudoku K7Q2 / Back to the puzzle / /puzzles/sudoku',
      ),
    ).toBeInTheDocument();
  });

  it('goes back to the page the print was started from when there is one', async () => {
    usePuzzlePrintStore.setState({
      pending: {
        kind: 'sudoku',
        part: 'answers',
        content: CONTENT,
        backTo: '/puzzles/sudoku/answers?p=abc',
      },
    });
    renderScreen(<PuzzlePrintRoute />, {
      path: PATH,
      route: '/puzzles/sudoku/print?part=answers',
    });
    expect(
      await screen.findByText(
        'print screen for Sudoku K7Q2 / Back to the answers / /puzzles/sudoku/answers?p=abc',
      ),
    ).toBeInTheDocument();
  });
});
