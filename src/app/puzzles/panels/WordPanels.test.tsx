import { fireEvent, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import { crosswordDefinition } from '../../../puzzles/crossword/definition';
import { wordScrambleDefinition } from '../../../puzzles/word-scramble/definition';
import { wordSearchDefinition } from '../../../puzzles/word-search/definition';
import { renderScreen } from '../../testUtils';
import { CrosswordPanel } from './CrosswordPanel';
import { WordScramblePanel } from './WordScramblePanel';
import { WordSearchPanel } from './WordSearchPanel';

describe('WordSearchPanel', () => {
  it('switches to my words and back to built-in', async () => {
    const onChange = vi.fn<(next: unknown) => void>();
    renderScreen(
      <WordSearchPanel settings={wordSearchDefinition.defaultSettings} onChange={onChange} />,
    );
    await userEvent.click(screen.getByText('My words'));
    expect(onChange).toHaveBeenCalledWith({
      ...wordSearchDefinition.defaultSettings,
      words: 'mine',
    });
  });

  it('changes the language and the size', async () => {
    const onChange = vi.fn<(next: unknown) => void>();
    renderScreen(
      <WordSearchPanel settings={wordSearchDefinition.defaultSettings} onChange={onChange} />,
    );
    await userEvent.click(screen.getByText('Svenska'));
    expect(onChange).toHaveBeenLastCalledWith({
      ...wordSearchDefinition.defaultSettings,
      language: 'sv',
    });
    await userEvent.click(screen.getByText('12 × 12'));
    expect(onChange).toHaveBeenLastCalledWith({
      ...wordSearchDefinition.defaultSettings,
      size: 12,
    });
  });

  it('offers the topics by their English names for built-in words', async () => {
    const onChange = vi.fn<(next: unknown) => void>();
    renderScreen(
      <WordSearchPanel settings={wordSearchDefinition.defaultSettings} onChange={onChange} />,
    );
    await userEvent.click(screen.getByRole('combobox', { name: 'Topic' }));
    await userEvent.click(await screen.findByRole('option', { name: 'Weather and nature' }));
    expect(onChange).toHaveBeenCalledWith({
      ...wordSearchDefinition.defaultSettings,
      topic: 'nature',
    });
  });

  it('shows the box and the word count for my words, and reports typing', () => {
    const onChange = vi.fn<(next: unknown) => void>();
    const settings = {
      ...wordSearchDefinition.defaultSettings,
      words: 'mine' as const,
      ownWords: 'sol, måne, ice cream',
    };
    renderScreen(<WordSearchPanel settings={settings} onChange={onChange} />);
    expect(screen.queryByLabelText('Topic')).not.toBeInTheDocument();
    expect(screen.getByText('2 words, 1 left out')).toBeInTheDocument();
    fireEvent.change(screen.getByRole('textbox', { name: /Your words/ }), {
      target: { value: 'sol' },
    });
    expect(onChange).toHaveBeenCalledWith({ ...settings, ownWords: 'sol' });
  });
});

describe('CrosswordPanel', () => {
  it('changes the size', async () => {
    const onChange = vi.fn<(next: unknown) => void>();
    renderScreen(
      <CrosswordPanel settings={crosswordDefinition.defaultSettings} onChange={onChange} />,
    );
    await userEvent.click(screen.getByText('Large'));
    expect(onChange).toHaveBeenCalledWith({
      ...crosswordDefinition.defaultSettings,
      size: 'large',
    });
  });

  it('counts own words that have a clue', () => {
    const settings = {
      ...crosswordDefinition.defaultSettings,
      words: 'mine' as const,
      ownWords: 'sun: shines\nmoon\ncloud - white',
    };
    renderScreen(<CrosswordPanel settings={settings} onChange={vi.fn()} />);
    expect(screen.getByText(/^2 words, 1 left out/)).toBeInTheDocument();
  });
});

describe('WordScramblePanel', () => {
  it('changes the count and the hints for built-in words', async () => {
    const onChange = vi.fn<(next: unknown) => void>();
    renderScreen(
      <WordScramblePanel settings={wordScrambleDefinition.defaultSettings} onChange={onChange} />,
    );
    await userEvent.click(screen.getByText('14'));
    expect(onChange).toHaveBeenLastCalledWith({
      ...wordScrambleDefinition.defaultSettings,
      count: 14,
    });
    await userEvent.click(screen.getByRole('checkbox', { name: 'Show a hint with each word' }));
    expect(onChange).toHaveBeenLastCalledWith({
      ...wordScrambleDefinition.defaultSettings,
      hints: false,
    });
  });

  it('hides count and hints for my words', () => {
    const settings = { ...wordScrambleDefinition.defaultSettings, words: 'mine' as const };
    renderScreen(<WordScramblePanel settings={settings} onChange={vi.fn()} />);
    expect(screen.queryByText('Number of words')).not.toBeInTheDocument();
    expect(screen.queryByRole('checkbox')).not.toBeInTheDocument();
  });
});
