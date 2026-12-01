import { screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import { templatesFor } from '../../templates';
import { renderScreen } from '../testUtils';
import { TemplateCard } from './TemplateCard';
import { templateSize } from './templateSize';

function templateById(id: string) {
  const template = templatesFor('en').find((candidate) => candidate.id === id);
  if (template === undefined) throw new Error(`No template ${id}`);
  return template;
}

describe('TemplateCard', () => {
  it('keeps its accessible name and shows the size', () => {
    renderScreen(<TemplateCard template={templateById('pantry-jar')} onPick={vi.fn()} />);
    expect(screen.getByRole('button', { name: 'Use template Pantry jar' })).toBeInTheDocument();
    expect(screen.getByText('57 × 25 mm')).toBeInTheDocument();
  });

  it('describes round labels, strips and banners', () => {
    expect(templateSize(templateById('spice-jar').content.format)).toBe('Ø 30 mm');
    expect(templateSize(templateById('moving-box').content.format)).toBe('Strip 80 mm');
    expect(templateSize(templateById('birthday-banner').content.format)).toBe('Banner 175 mm');
  });
});
