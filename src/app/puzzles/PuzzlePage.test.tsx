import { screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import { within } from '@testing-library/react';
import type { DocumentContent } from '../../document/schema';
import {
  getPuzzleRow,
  recordPuzzlePrint,
  savePuzzleRow,
  type PuzzlePrintEntry,
  type PuzzleRow,
} from '../../storage';
import { TEST_NOW } from '../../test/setup';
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
  answersQr: false,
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
    await screen.findByLabelText('Heading');
    await waitFor(async () => {
      expect((await getPuzzleRow('sudoku'))?.code).toMatch(/^[2-9A-HJ-NP-Z]{4}$/);
    });
  });

  it('shows no puzzle code and explains New puzzle', async () => {
    await savePuzzleRow(STORED);
    show();
    expect(await screen.findByLabelText('Heading')).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: /^Puzzle code/ })).not.toBeInTheDocument();
    expect(screen.queryByText('K7Q2')).not.toBeInTheDocument();
    expect(screen.getByText('Shuffles a new one with the same settings.')).toBeInTheDocument();
  });

  it('uses the stored row', async () => {
    await savePuzzleRow(STORED);
    show();
    expect(await screen.findByLabelText('Heading')).toHaveValue('Stored heading');
    expect(screen.getByLabelText('Text at the bottom')).toHaveValue('Stored footer');
    expect(screen.getByRole('checkbox', { name: 'Print the rules' })).toBeChecked();
    expect(screen.getByRole('radio', { name: 'At the bottom' })).toBeChecked();
    expect(screen.getByRole('radio', { name: 'Hard' })).toBeChecked();
    expect(screen.queryByRole('button', { name: 'Print answers' })).not.toBeInTheDocument();
  });

  it('passes the changed level to the preview and remembers it', async () => {
    await savePuzzleRow({ ...STORED, settings: { level: 'easy' } });
    const user = userEvent.setup();
    show();
    await screen.findByLabelText('Heading');
    const before = await previewText();
    await user.click(await screen.findByRole('radio', { name: 'Expert' }));
    await waitFor(async () => {
      expect(await previewText()).not.toBe(before);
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

  it('shows the QR checkbox for Separate and None answers only, and stores it', async () => {
    const user = userEvent.setup();
    show();
    const box = await screen.findByRole('checkbox', { name: 'QR code for the answers' });
    expect(box).not.toBeChecked();
    expect(
      screen.getByText('Scan the strip with a phone camera to see the answers.'),
    ).toBeInTheDocument();
    await user.click(box);
    await waitFor(async () => {
      expect((await getPuzzleRow('sudoku'))?.answersQr).toBe(true);
    });
    await user.click(screen.getByRole('radio', { name: 'None' }));
    expect(screen.getByRole('checkbox', { name: 'QR code for the answers' })).toBeChecked();
    await user.click(screen.getByRole('radio', { name: 'At the bottom' }));
    expect(
      screen.queryByRole('checkbox', { name: 'QR code for the answers' }),
    ).not.toBeInTheDocument();
  });

  it('puts the QR code on the preview and on the printed strip when ticked', async () => {
    await savePuzzleRow({ ...STORED, answers: 'separate', answersQr: true });
    const user = userEvent.setup();
    show();
    await waitFor(async () => {
      expect(await previewText()).toContain('Scan for the answers');
    });
    await user.click(await screen.findByRole('button', { name: 'Print' }));
    const pending = usePuzzlePrintStore.getState().pending;
    expect(pending?.content.elements.some((e) => e.type === 'qr')).toBe(true);
  });

  it('leaves the QR code out of the answers strip', async () => {
    await savePuzzleRow({ ...STORED, answers: 'separate', answersQr: true });
    const user = userEvent.setup();
    show();
    await user.click(await screen.findByRole('button', { name: 'Print answers' }));
    const pending = usePuzzlePrintStore.getState().pending;
    expect(pending?.content.elements.some((e) => e.type === 'qr')).toBe(false);
  });

  it('says so when the link is too long for a QR code', async () => {
    await savePuzzleRow({
      ...STORED,
      kind: 'secret-code',
      answers: 'separate',
      answersQr: true,
      heading: 'x'.repeat(400),
      settings: { message: 'HEJ', symbols: 'shapes' },
    });
    renderScreen(<PuzzlePage />, { path: PATH, route: '/puzzles/secret-code' });
    expect(
      await screen.findByText(
        'Too much text for a QR code. Shorten your own text or words to get one.',
      ),
    ).toBeInTheDocument();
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

  it('goes back to the chooser for an unknown kind', async () => {
    renderScreen(<PuzzlePage />, { path: PATH, route: '/puzzles/not-a-puzzle' });
    await waitFor(() => {
      expect(screen.getByTestId('location')).toHaveTextContent(/^\/puzzles$/);
    });
  });
});

const PRINTED: PuzzlePrintEntry = {
  kind: 'sudoku',
  label: 'Hard',
  settings: { level: 'easy' },
  heading: 'Sunday sudoku',
  footer: 'Printed footer',
  printRules: true,
  answers: 'none',
  answersQr: true,
  code: 'ZZ99',
  locale: 'en',
};

/** Records a print at a local time, then puts the pinned clock back. */
async function printedAt(entry: PuzzlePrintEntry, at: Date): Promise<void> {
  vi.setSystemTime(at);
  await recordPuzzlePrint(entry);
  vi.setSystemTime(TEST_NOW);
}

describe('PuzzlePage: printed before', () => {
  it('is hidden while nothing was printed', async () => {
    show();
    await screen.findByLabelText('Heading');
    expect(screen.queryByText('Printed before')).not.toBeInTheDocument();
    expect(screen.queryByText('The 20 latest are kept on this phone.')).not.toBeInTheDocument();
  });

  it('lists the prints newest first with heading, label and time', async () => {
    await printedAt({ ...PRINTED, heading: 'Older', code: 'OLD1' }, new Date(2026, 2, 10, 9, 12));
    await printedAt({ ...PRINTED, heading: '', code: 'NEW1' }, new Date(2026, 2, 11, 9, 30));
    show();
    const items = await screen.findAllByRole('listitem');
    expect(items).toHaveLength(2);
    const [newest, older] = items.map((item) => within(item));
    expect(newest?.getByText('Sudoku')).toBeInTheDocument();
    expect(newest?.getByText('Hard · today 09:30')).toBeInTheDocument();
    expect(older?.getByText('Older')).toBeInTheDocument();
    expect(older?.getByText('Hard · yesterday 09:12')).toBeInTheDocument();
    expect(screen.getByText('Printed before')).toBeInTheDocument();
    expect(screen.getByText('The 20 latest are kept on this phone.')).toBeInTheDocument();
  });

  it('only lists the prints of this kind', async () => {
    await printedAt({ ...PRINTED, kind: 'maze', heading: 'A maze' }, new Date(2026, 2, 11, 9, 0));
    show();
    await screen.findByLabelText('Heading');
    expect(screen.queryByText('A maze')).not.toBeInTheDocument();
  });

  it('has an Answers button for a kind with answers', async () => {
    await printedAt(PRINTED, new Date(2026, 2, 11, 9, 0));
    show();
    expect(
      await screen.findByRole('button', { name: 'Answers: Sunday sudoku' }),
    ).toBeInTheDocument();
  });

  it('has no Answers button for a kind without answers', async () => {
    await printedAt(
      { ...PRINTED, kind: 'tic-tac-toe', heading: 'Noughts', settings: {} },
      new Date(2026, 2, 11, 9, 0),
    );
    renderScreen(<PuzzlePage />, { path: PATH, route: '/puzzles/tic-tac-toe' });
    expect(await screen.findByRole('button', { name: 'Print again: Noughts' })).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: /^Answers:/ })).not.toBeInTheDocument();
  });

  it('Print again composes the snapshot, sets the pending print and opens the print screen', async () => {
    await printedAt(PRINTED, new Date(2026, 2, 11, 9, 0));
    const user = userEvent.setup();
    show();
    await user.click(await screen.findByRole('button', { name: 'Print again: Sunday sudoku' }));
    const pending = usePuzzlePrintStore.getState().pending;
    expect(pending?.kind).toBe('sudoku');
    expect(pending?.part).toBe('puzzle');
    expect(pending?.label).toBe('Easy');
    expect(pending?.snapshot).toEqual({
      kind: 'sudoku',
      settings: { level: 'easy' },
      heading: 'Sunday sudoku',
      footer: 'Printed footer',
      printRules: true,
      answers: 'none',
      answersQr: true,
      code: 'ZZ99',
      locale: 'en',
    });
    expect(pending?.content.name).toBe('Sudoku ZZ99');
    expect(pending?.content.elements.some((e) => e.type === 'qr')).toBe(true);
    expect(await screen.findByTestId('location')).toHaveTextContent(/^\/puzzles\/sudoku\/print$/);
  });

  it('Answers prints the answers part of the snapshot', async () => {
    await printedAt(PRINTED, new Date(2026, 2, 11, 9, 0));
    const user = userEvent.setup();
    show();
    await user.click(await screen.findByRole('button', { name: 'Answers: Sunday sudoku' }));
    expect(usePuzzlePrintStore.getState().pending?.part).toBe('answers');
    expect(await screen.findByTestId('location')).toHaveTextContent(
      '/puzzles/sudoku/print?part=answers',
    );
  });

  it('tapping the row loads the snapshot into the page and the stored row', async () => {
    await savePuzzleRow(STORED);
    await printedAt(PRINTED, new Date(2026, 2, 11, 9, 0));
    // jsdom has no Element.scrollTo; the settings panel is what scrolls.
    const scrollTo = vi.fn();
    Element.prototype.scrollTo = scrollTo;
    const user = userEvent.setup();
    show();
    await user.click(await screen.findByRole('button', { name: /^Sunday sudoku/ }));
    expect(screen.getByLabelText('Heading')).toHaveValue('Sunday sudoku');
    expect(screen.getByLabelText('Text at the bottom')).toHaveValue('Printed footer');
    expect(screen.getByRole('radio', { name: 'Easy' })).toBeChecked();
    expect(screen.getByRole('radio', { name: 'None' })).toBeChecked();
    expect(screen.getByRole('checkbox', { name: 'QR code for the answers' })).toBeChecked();
    await waitFor(async () => {
      expect(await getPuzzleRow('sudoku')).toMatchObject({
        settings: { level: 'easy' },
        heading: 'Sunday sudoku',
        footer: 'Printed footer',
        printRules: true,
        answers: 'none',
        answersQr: true,
        code: 'ZZ99',
      });
    });
    expect(scrollTo).toHaveBeenCalledWith({ top: 0, behavior: 'smooth' });
    Reflect.deleteProperty(Element.prototype, 'scrollTo');
  });
});
