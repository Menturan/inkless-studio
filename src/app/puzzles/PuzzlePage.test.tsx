import { screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import type { DocumentContent } from '../../document/schema';
import { getPuzzleRow, savePuzzleRow, type PuzzleRow } from '../../storage';
import { renderScreen, setUpScreenTest } from '../testUtils';
import { PuzzlePage } from './PuzzlePage';
import { usePuzzlePrintStore } from './puzzlePrintStore';

vi.mock('./PuzzlePreview', () => ({
  PuzzlePreview: ({ content }: { content: DocumentContent | null }) => (
    <div data-testid="preview">{content === null ? '' : JSON.stringify(content)}</div>
  ),
}));

setUpScreenTest();

const PATH = '/puzzles/:kind';

function show() {
  return renderScreen(<PuzzlePage />, { path: PATH, route: '/puzzles/sudoku' });
}

async function previewText(): Promise<string> {
  return (await screen.findByTestId('preview')).textContent;
}

const STORED: PuzzleRow = {
  kind: 'sudoku',
  settings: { level: 'hard' },
  heading: 'Stored heading',
  footer: 'Stored footer',
  printRules: true,
  answers: 'bottom',
  code: 'K7Q2',
  printSettings: { darkness: 4, mode: '4bpp' },
};

describe('PuzzlePage', () => {
  it('starts from the defaults of the kind', async () => {
    show();
    expect(await screen.findByLabelText('Heading')).toHaveValue('Sudoku');
    expect(screen.getByLabelText('Text at the bottom')).toHaveValue('');
    expect(screen.getByRole('checkbox', { name: 'Print the rules' })).not.toBeChecked();
    expect(screen.getByRole('radio', { name: 'Separate' })).toBeChecked();
    expect(screen.getByRole('radio', { name: 'Medium' })).toBeChecked();
    await waitFor(() => {
      expect(screen.getByText(/^Strip · \d+ mm$/)).toBeInTheDocument();
    });
  });

  it('keeps the first code in storage so it survives leaving the page', async () => {
    show();
    const pill = await screen.findByRole('button', { name: /^Puzzle code/ });
    await waitFor(async () => {
      expect((await getPuzzleRow('sudoku'))?.code).toBe(pill.textContent.replace(/^Puzzle/, ''));
    });
  });

  it('uses the stored row', async () => {
    await savePuzzleRow(STORED);
    show();
    expect(await screen.findByLabelText('Heading')).toHaveValue('Stored heading');
    expect(screen.getByLabelText('Text at the bottom')).toHaveValue('Stored footer');
    expect(screen.getByRole('checkbox', { name: 'Print the rules' })).toBeChecked();
    expect(screen.getByRole('radio', { name: 'At the bottom' })).toBeChecked();
    expect(screen.getByRole('radio', { name: 'Hard' })).toBeChecked();
    expect(screen.getByRole('button', { name: /^Puzzle code K7Q2/ })).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: 'Print answers' })).not.toBeInTheDocument();
  });

  it('passes the changed level to the preview and remembers it', async () => {
    await savePuzzleRow({ ...STORED, settings: { level: 'easy' } });
    const user = userEvent.setup();
    show();
    await user.click(await screen.findByRole('radio', { name: 'Expert' }));
    await waitFor(async () => {
      expect(await previewText()).toContain('EXPERT');
    });
    expect((await getPuzzleRow('sudoku'))?.settings).toEqual({ level: 'expert' });
  });

  it('passes the heading and rules choice to the preview and remembers the heading', async () => {
    const user = userEvent.setup();
    show();
    const heading = await screen.findByLabelText('Heading');
    await user.clear(heading);
    await user.type(heading, 'Sunday sudoku');
    await user.click(screen.getByRole('checkbox', { name: 'Print the rules' }));
    await waitFor(async () => {
      const text = await previewText();
      expect(text).toContain('Sunday sudoku');
      expect(text).toContain('Rules box');
    });
    await waitFor(async () => {
      expect((await getPuzzleRow('sudoku'))?.heading).toBe('Sunday sudoku');
    });
  });

  it('shows the Print answers button only for Separate answers', async () => {
    const user = userEvent.setup();
    show();
    expect(await screen.findByRole('button', { name: 'Print answers' })).toBeInTheDocument();
    await user.click(screen.getByRole('radio', { name: 'None' }));
    expect(screen.queryByRole('button', { name: 'Print answers' })).not.toBeInTheDocument();
    expect(screen.getByText('No answers are printed.')).toBeInTheDocument();
  });

  it('validates a typed puzzle code and uses it', async () => {
    const user = userEvent.setup();
    show();
    await user.click(await screen.findByRole('button', { name: /^Puzzle code/ }));
    const field = await screen.findByLabelText('Puzzle code');
    await user.type(field, 'ab0');
    await user.click(screen.getByRole('button', { name: 'Use code' }));
    expect(screen.getByText(/A code has 4 letters or digits/)).toBeInTheDocument();
    await user.clear(field);
    await user.type(field, 'k7q2');
    await user.click(screen.getByRole('button', { name: 'Use code' }));
    expect(await screen.findByRole('button', { name: /^Puzzle code K7Q2/ })).toBeInTheDocument();
    await waitFor(async () => {
      expect((await getPuzzleRow('sudoku'))?.code).toBe('K7Q2');
    });
  });

  it('draws a new code for New puzzle', async () => {
    await savePuzzleRow(STORED);
    const user = userEvent.setup();
    show();
    await user.click(await screen.findByRole('button', { name: 'New puzzle' }));
    await waitFor(async () => {
      expect((await getPuzzleRow('sudoku'))?.code).not.toBe('K7Q2');
    });
  });

  it('Print stores the composed puzzle and opens the print screen', async () => {
    await savePuzzleRow(STORED);
    const user = userEvent.setup();
    show();
    await user.click(await screen.findByRole('button', { name: 'Print' }));
    const pending = usePuzzlePrintStore.getState().pending;
    expect(pending?.kind).toBe('sudoku');
    expect(pending?.part).toBe('puzzle');
    expect(pending?.content.name).toBe('Sudoku K7Q2');
    expect(pending?.content.format.kind).toBe('strip');
    expect(await screen.findByTestId('location')).toHaveTextContent('/puzzles/sudoku/print');
  });

  it('Print answers stores the answers part', async () => {
    await savePuzzleRow({ ...STORED, answers: 'separate' });
    const user = userEvent.setup();
    show();
    await user.click(await screen.findByRole('button', { name: 'Print answers' }));
    expect(usePuzzlePrintStore.getState().pending?.part).toBe('answers');
    expect(await screen.findByTestId('location')).toHaveTextContent(
      '/puzzles/sudoku/print?part=answers',
    );
  });

  it('goes back to the chooser for a kind without a screen', async () => {
    renderScreen(<PuzzlePage />, { path: PATH, route: '/puzzles/crossword' });
    await waitFor(() => {
      expect(screen.getByTestId('location')).toHaveTextContent(/^\/puzzles$/);
    });
  });
});
