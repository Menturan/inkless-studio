import { screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import { renderScreen, setUpScreenTest } from '../../testUtils';
import { BinaryPanel } from './BinaryPanel';
import { MazePanel } from './MazePanel';
import { SlitherlinkPanel } from './SlitherlinkPanel';
import { StarBattlePanel } from './StarBattlePanel';

setUpScreenTest();

describe('BinaryPanel', () => {
  it('reports the whole new settings when the size or the level changes', async () => {
    const onChange = vi.fn();
    renderScreen(<BinaryPanel settings={{ size: 8, level: 'easy' }} onChange={onChange} />);
    await userEvent.click(screen.getByText('10 × 10'));
    expect(onChange).toHaveBeenLastCalledWith({ size: 10, level: 'easy' });
    await userEvent.click(screen.getByText('Hard'));
    expect(onChange).toHaveBeenLastCalledWith({ size: 8, level: 'hard' });
  });

  it('falls back to defaults for broken settings', () => {
    renderScreen(<BinaryPanel settings={undefined} onChange={vi.fn()} />);
    expect(screen.getByRole('radio', { name: '8 × 8' })).toBeChecked();
    expect(screen.getByRole('radio', { name: 'Easy' })).toBeChecked();
  });
});

describe('SlitherlinkPanel', () => {
  it('reports the size as columns × rows key and the level', async () => {
    const onChange = vi.fn();
    renderScreen(
      <SlitherlinkPanel settings={{ size: '7x7', level: 'easy' }} onChange={onChange} />,
    );
    await userEvent.click(screen.getByText('8 × 10'));
    expect(onChange).toHaveBeenLastCalledWith({ size: '8x10', level: 'easy' });
    await userEvent.click(screen.getByText('Hard'));
    expect(onChange).toHaveBeenLastCalledWith({ size: '7x7', level: 'hard' });
  });
});

describe('StarBattlePanel', () => {
  it('reports the size and says how many stars it has', async () => {
    const onChange = vi.fn();
    renderScreen(<StarBattlePanel settings={{ size: 8 }} onChange={onChange} />);
    expect(screen.getByText(/One star/)).toBeInTheDocument();
    await userEvent.click(screen.getByText('10 × 10'));
    expect(onChange).toHaveBeenLastCalledWith({ size: 10 });
  });
});

describe('MazePanel', () => {
  it('reports shape, size and length', async () => {
    const onChange = vi.fn();
    renderScreen(
      <MazePanel
        settings={{ shape: 'square', size: 'medium', lengthMm: 80 }}
        onChange={onChange}
      />,
    );
    await userEvent.click(screen.getByText('Large'));
    expect(onChange).toHaveBeenLastCalledWith({ shape: 'square', size: 'large', lengthMm: 80 });
    await userEvent.click(screen.getByText('Round'));
    expect(onChange).toHaveBeenLastCalledWith({ shape: 'round', size: 'medium', lengthMm: 80 });
    const slider = screen.getByRole('slider');
    slider.focus();
    await userEvent.keyboard('{ArrowRight}');
    expect(onChange).toHaveBeenLastCalledWith({ shape: 'square', size: 'medium', lengthMm: 90 });
  });

  it('hides the length for a round maze', () => {
    renderScreen(
      <MazePanel settings={{ shape: 'round', size: 'small', lengthMm: 120 }} onChange={vi.fn()} />,
    );
    expect(screen.queryByRole('slider')).not.toBeInTheDocument();
    expect(screen.queryByText(/Length/)).not.toBeInTheDocument();
  });
});
