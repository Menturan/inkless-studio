import { screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import { picturesForSize } from '../../../puzzles/nonogram/generate';
import { renderScreen, setUpScreenTest } from '../../testUtils';
import { FutoshikiPanel } from './FutoshikiPanel';
import { KenkenPanel } from './KenkenPanel';
import { NonogramPanel } from './NonogramPanel';
import { SkyscrapersPanel } from './SkyscrapersPanel';

setUpScreenTest();

describe('NonogramPanel', () => {
  it('reports the picked picture, Random first', async () => {
    const onChange = vi.fn();
    renderScreen(<NonogramPanel settings={{ picture: 'random', size: 10 }} onChange={onChange} />);
    await userEvent.click(screen.getByRole('combobox', { name: 'Picture' }));
    const options = screen.getAllByRole('option');
    expect(options[0]).toHaveTextContent('Random');
    expect(options).toHaveLength(picturesForSize(10).length + 1);
    await userEvent.click(screen.getByRole('option', { name: 'Heart' }));
    expect(onChange).toHaveBeenLastCalledWith({ picture: 'heart', size: 10 });
  });

  it('reports the size and keeps a picture that exists at it', async () => {
    const onChange = vi.fn();
    renderScreen(<NonogramPanel settings={{ picture: 'heart', size: 10 }} onChange={onChange} />);
    await userEvent.click(screen.getByText('15 × 15'));
    expect(onChange).toHaveBeenLastCalledWith({ picture: 'heart', size: 15 });
  });

  it('resets the picture to random when the new size does not have it', async () => {
    const onChange = vi.fn();
    renderScreen(<NonogramPanel settings={{ picture: 'moon', size: 10 }} onChange={onChange} />);
    await userEvent.click(screen.getByText('15 × 15'));
    expect(onChange).toHaveBeenLastCalledWith({ picture: 'random', size: 15 });
  });

  it('falls back to defaults for broken settings', () => {
    renderScreen(<NonogramPanel settings={undefined} onChange={vi.fn()} />);
    expect(screen.getByRole('radio', { name: '10 × 10' })).toBeChecked();
    expect(screen.getByRole('combobox', { name: 'Picture' })).toHaveValue('Random');
  });
});

describe('KenkenPanel', () => {
  it('reports the whole new settings when the size or the operations change', async () => {
    const onChange = vi.fn();
    renderScreen(<KenkenPanel settings={{ size: 5, operations: 'addsub' }} onChange={onChange} />);
    await userEvent.click(screen.getByText('6 × 6'));
    expect(onChange).toHaveBeenLastCalledWith({ size: 6, operations: 'addsub' });
    await userEvent.click(screen.getByText('+ − × ÷'));
    expect(onChange).toHaveBeenLastCalledWith({ size: 5, operations: 'all' });
    await userEvent.click(screen.getByRole('radio', { name: '+' }));
    expect(onChange).toHaveBeenLastCalledWith({ size: 5, operations: 'add' });
  });

  it('falls back to defaults for broken settings', () => {
    renderScreen(<KenkenPanel settings={null} onChange={vi.fn()} />);
    expect(screen.getByRole('radio', { name: '5 × 5' })).toBeChecked();
    expect(screen.getByRole('radio', { name: '+ −' })).toBeChecked();
  });
});

describe('SkyscrapersPanel', () => {
  it('reports the whole new settings when the size or the level changes', async () => {
    const onChange = vi.fn();
    renderScreen(<SkyscrapersPanel settings={{ size: 5, level: 'easy' }} onChange={onChange} />);
    await userEvent.click(screen.getByText('4 × 4'));
    expect(onChange).toHaveBeenLastCalledWith({ size: 4, level: 'easy' });
    await userEvent.click(screen.getByText('Hard'));
    expect(onChange).toHaveBeenLastCalledWith({ size: 5, level: 'hard' });
  });
});

describe('FutoshikiPanel', () => {
  it('reports the whole new settings when the size or the level changes', async () => {
    const onChange = vi.fn();
    renderScreen(<FutoshikiPanel settings={{ size: 5, level: 'medium' }} onChange={onChange} />);
    await userEvent.click(screen.getByText('6 × 6'));
    expect(onChange).toHaveBeenLastCalledWith({ size: 6, level: 'medium' });
    await userEvent.click(screen.getByText('Easy'));
    expect(onChange).toHaveBeenLastCalledWith({ size: 5, level: 'easy' });
    await userEvent.click(screen.getByText('Hard'));
    expect(onChange).toHaveBeenLastCalledWith({ size: 5, level: 'hard' });
  });
});
