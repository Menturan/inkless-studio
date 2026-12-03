import { screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import type { DocumentContent } from '../../document/schema';
import { renderScreen, setUpScreenTest } from '../testUtils';
import { buildAnswersLink } from './answersLink';
import { usePuzzlePrintStore } from './puzzlePrintStore';
import { PuzzleAnswersRoute } from './PuzzleAnswersRoute';

vi.mock('./PuzzlePreview', () => ({
  PuzzlePreview: ({ content }: { content: DocumentContent | null }) => (
    <div data-testid="preview">{content === null ? '' : JSON.stringify(content)}</div>
  ),
}));

setUpScreenTest();

const PATH = '/puzzles/:kind/answers';

function linkRoute(kind: string, heading: string): string {
  const link = buildAnswersLink(kind, {
    code: 'K7Q2',
    locale: 'en',
    heading,
    settings: { level: 'hard' },
  });
  if (link === null) throw new Error('no link');
  return link.slice(link.indexOf('#') + 1);
}

beforeEach(() => {
  usePuzzlePrintStore.setState({ pending: null });
});

describe('PuzzleAnswersRoute', () => {
  it('shows the banner, the answers preview and both buttons for a valid link', async () => {
    renderScreen(<PuzzleAnswersRoute />, {
      path: PATH,
      route: linkRoute('sudoku', 'Söndagssudoku'),
    });
    expect(await screen.findByText('Answers for "Söndagssudoku"')).toBeInTheDocument();
    expect(screen.getByText(/^Sudoku, Hard\. Check your solution/)).toBeInTheDocument();
    expect(screen.getByRole('heading', { name: 'Sudoku · answers' })).toBeInTheDocument();
    expect(screen.getByText('From a printed puzzle')).toBeInTheDocument();
    expect(screen.getByTestId('preview')).toHaveTextContent('Söndagssudoku');
    expect(screen.getByTestId('preview')).toHaveTextContent('Answers');
    expect(screen.getByRole('button', { name: 'Print the answers' })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Print this puzzle' })).toBeInTheDocument();
  });

  it('prints the answers with a way back to this page', async () => {
    const route = linkRoute('sudoku', 'Söndagssudoku');
    const user = userEvent.setup();
    renderScreen(<PuzzleAnswersRoute />, { path: PATH, route });
    await user.click(await screen.findByRole('button', { name: 'Print the answers' }));
    const pending = usePuzzlePrintStore.getState().pending;
    expect(pending?.kind).toBe('sudoku');
    expect(pending?.part).toBe('answers');
    expect(pending?.backTo).toBe(route);
    expect(pending?.label).toBe('Hard');
    expect(pending?.snapshot).toEqual({
      kind: 'sudoku',
      settings: { level: 'hard' },
      heading: 'Söndagssudoku',
      footer: '',
      printRules: false,
      answers: 'none',
      answersQr: false,
      code: 'K7Q2',
      locale: 'en',
    });
    expect(await screen.findByTestId('location')).toHaveTextContent(
      '/puzzles/sudoku/print?part=answers',
    );
  });

  it('prints the puzzle without QR code or footer, with the same heading', async () => {
    const route = linkRoute('sudoku', 'Söndagssudoku');
    const user = userEvent.setup();
    renderScreen(<PuzzleAnswersRoute />, { path: PATH, route });
    await user.click(await screen.findByRole('button', { name: 'Print this puzzle' }));
    const pending = usePuzzlePrintStore.getState().pending;
    expect(pending?.part).toBe('puzzle');
    expect(pending?.backTo).toBe(route);
    const elements = pending?.content.elements ?? [];
    expect(elements.some((e) => e.type === 'qr')).toBe(false);
    expect(elements.some((e) => e.type === 'text' && e.text === 'Söndagssudoku')).toBe(true);
    expect(await screen.findByTestId('location')).toHaveTextContent(/\/puzzles\/sudoku\/print$/);
  });

  it.each([
    ['a broken payload', '/puzzles/sudoku/answers?p=%%%'],
    ['no payload', '/puzzles/sudoku/answers'],
    ['an unknown kind', '/puzzles/nope/answers?p=abc'],
    ['a kind without answers', linkRoute('bingo', 'x')],
  ])('shows the error for %s', async (_name, route) => {
    renderScreen(<PuzzleAnswersRoute />, { path: PATH, route });
    expect(
      await screen.findByText('This QR code is not from a puzzle this app can open.'),
    ).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'Go to Puzzles' })).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: 'Print the answers' })).not.toBeInTheDocument();
  });
});
