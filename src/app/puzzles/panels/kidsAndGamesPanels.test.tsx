import { screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import { renderScreen, setUpScreenTest } from '../../testUtils';
import { BattleshipPanel } from './BattleshipPanel';
import { BingoPanel } from './BingoPanel';
import { DotToDotPanel } from './DotToDotPanel';
import { DotsAndBoxesPanel } from './DotsAndBoxesPanel';
import { MathSheetPanel } from './MathSheetPanel';
import { SecretCodePanel } from './SecretCodePanel';
import { TicTacToePanel } from './TicTacToePanel';

setUpScreenTest();

describe('DotToDotPanel', () => {
  it('reports the whole new settings when the dots change', async () => {
    const onChange = vi.fn();
    renderScreen(<DotToDotPanel settings={{ picture: 'cat', dots: 'some' }} onChange={onChange} />);
    await userEvent.click(screen.getByText('Many (50)'));
    expect(onChange).toHaveBeenLastCalledWith({ picture: 'cat', dots: 'many' });
  });

  it('falls back to defaults for broken settings', () => {
    renderScreen(<DotToDotPanel settings={undefined} onChange={vi.fn()} />);
    expect(screen.getByRole('radio', { name: 'Some (30)' })).toBeChecked();
    expect(screen.getByRole('combobox', { name: 'Picture' })).toHaveValue('Random');
  });
});

describe('SecretCodePanel', () => {
  it('reports the message and the symbol set', async () => {
    const onChange = vi.fn();
    renderScreen(
      <SecretCodePanel settings={{ message: '', symbols: 'shapes' }} onChange={onChange} />,
    );
    await userEvent.click(screen.getByText('Morse'));
    expect(onChange).toHaveBeenLastCalledWith({ message: '', symbols: 'morse' });
    await userEvent.type(screen.getByRole('textbox', { name: 'Your message' }), 'H');
    expect(onChange).toHaveBeenLastCalledWith({ message: 'H', symbols: 'shapes' });
  });
});

describe('MathSheetPanel', () => {
  it('adds an operation, keeps at least one, and reports range and count', async () => {
    const onChange = vi.fn();
    renderScreen(
      <MathSheetPanel
        settings={{ operations: ['add'], range: 'to20', count: 20 }}
        onChange={onChange}
      />,
    );
    expect(screen.getByRole('checkbox', { name: /Plus/ })).toBeDisabled();
    await userEvent.click(screen.getByRole('checkbox', { name: /Times/ }));
    expect(onChange).toHaveBeenLastCalledWith({
      operations: ['add', 'mul'],
      range: 'to20',
      count: 20,
    });
    await userEvent.click(screen.getByText('To 100'));
    expect(onChange).toHaveBeenLastCalledWith({ operations: ['add'], range: 'to100', count: 20 });
    await userEvent.click(screen.getByText('30'));
    expect(onChange).toHaveBeenLastCalledWith({ operations: ['add'], range: 'to20', count: 30 });
  });
});

describe('BingoPanel', () => {
  it('shows the words box only for words and counts the words', async () => {
    const onChange = vi.fn();
    renderScreen(
      <BingoPanel
        settings={{ content: 'numbers', words: '', cards: 4, callList: true }}
        onChange={onChange}
      />,
    );
    expect(screen.queryByRole('textbox')).not.toBeInTheDocument();
    await userEvent.click(screen.getByText('My words'));
    expect(onChange).toHaveBeenLastCalledWith({
      content: 'words',
      words: '',
      cards: 4,
      callList: true,
    });
  });

  it('reports the call list and the number of cards', async () => {
    const onChange = vi.fn();
    renderScreen(
      <BingoPanel
        settings={{ content: 'words', words: 'a, b', cards: 4, callList: true }}
        onChange={onChange}
      />,
    );
    expect(screen.getByText(/2 words. You need at least 24/)).toBeInTheDocument();
    await userEvent.click(screen.getByRole('checkbox', { name: /Call list/ }));
    expect(onChange).toHaveBeenLastCalledWith({
      content: 'words',
      words: 'a, b',
      cards: 4,
      callList: false,
    });
    const slider = screen.getByRole('slider');
    slider.focus();
    await userEvent.keyboard('{ArrowRight}');
    expect(onChange).toHaveBeenLastCalledWith({
      content: 'words',
      words: 'a, b',
      cards: 5,
      callList: true,
    });
  });
});

describe('TicTacToePanel', () => {
  it('shows boards for 3 in a row and the length for 5 in a row', async () => {
    const onChange = vi.fn();
    renderScreen(
      <TicTacToePanel settings={{ mode: 'three', boards: 6, lengthMm: 100 }} onChange={onChange} />,
    );
    const slider = screen.getByRole('slider');
    slider.focus();
    await userEvent.keyboard('{ArrowRight}');
    expect(onChange).toHaveBeenLastCalledWith({ mode: 'three', boards: 7, lengthMm: 100 });
    await userEvent.click(screen.getByText('5 in a row'));
    expect(onChange).toHaveBeenLastCalledWith({ mode: 'five', boards: 6, lengthMm: 100 });
  });

  it('adjusts the length of the big grid', async () => {
    const onChange = vi.fn();
    renderScreen(
      <TicTacToePanel settings={{ mode: 'five', boards: 6, lengthMm: 100 }} onChange={onChange} />,
    );
    expect(screen.queryByText(/Boards:/)).not.toBeInTheDocument();
    const slider = screen.getByRole('slider');
    slider.focus();
    await userEvent.keyboard('{ArrowRight}');
    expect(onChange).toHaveBeenLastCalledWith({ mode: 'five', boards: 6, lengthMm: 110 });
  });
});

describe('DotsAndBoxesPanel', () => {
  it('reports the size and says how many dots it has', async () => {
    const onChange = vi.fn();
    renderScreen(<DotsAndBoxesPanel settings={{ size: 'medium' }} onChange={onChange} />);
    expect(screen.getByText(/7 × 7 dots/)).toBeInTheDocument();
    await userEvent.click(screen.getByText('Large'));
    expect(onChange).toHaveBeenLastCalledWith({ size: 'large' });
  });
});

describe('BattleshipPanel', () => {
  it('reports the size and lists the fleet', async () => {
    const onChange = vi.fn();
    renderScreen(<BattleshipPanel settings={{ size: 10 }} onChange={onChange} />);
    expect(screen.getByText(/1×5, 1×4, 2×3, 1×2/)).toBeInTheDocument();
    await userEvent.click(screen.getByText('8 × 8'));
    expect(onChange).toHaveBeenLastCalledWith({ size: 8 });
  });
});
