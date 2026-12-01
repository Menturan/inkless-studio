import { screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import { templatesFor } from '../../templates';
import { renderScreen } from '../testUtils';
import { TemplateCard } from './TemplateCard';
import { previewContentHeight } from './templatePreview';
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

  it('measures the height a preview needs for its lines, symbol and QR icon', () => {
    // Padding 2 × 10, lines 13 × 1.15 + 2 × 10 × 1.15, two gaps of 3.
    expect(previewContentHeight(templateById('freezer-label'))).toBe(64);
    expect(previewContentHeight(templateById('wifi-card'))).toBeGreaterThan(
      previewContentHeight(templateById('freezer-label')),
    );
  });

  it('widens a fixed-width card when its wide label would be too low for its lines', () => {
    // 57 × 25 mm at 64 px high is 146 px wide.
    renderScreen(
      <TemplateCard template={templateById('freezer-label')} width={112} onPick={vi.fn()} />,
    );
    expect(screen.getByRole('button', { name: 'Use template Freezer label' })).toHaveStyle({
      width: '146px',
    });
  });

  it('keeps the given width when the label is tall enough', () => {
    renderScreen(
      <TemplateCard template={templateById('spice-jar')} width={112} onPick={vi.fn()} />,
    );
    expect(screen.getByRole('button', { name: /^Use template/ })).toHaveStyle({ width: '112px' });
  });
});
