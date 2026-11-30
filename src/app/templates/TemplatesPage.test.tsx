import { screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it } from 'vitest';
import { TEMPLATES } from '../../templates';
import { listProjects } from '../../storage';
import { renderScreen, setUpScreenTest } from '../testUtils';
import { TemplatesPage } from './TemplatesPage';

setUpScreenTest();

describe('TemplatesPage', () => {
  it('shows every template', () => {
    renderScreen(<TemplatesPage />);
    expect(screen.getAllByRole('button', { name: /^Use template/ })).toHaveLength(TEMPLATES.length);
    expect(screen.getByRole('link', { name: 'Back' })).toHaveAttribute('href', '/');
  });

  it('filters by category with chips', async () => {
    renderScreen(<TemplatesPage />);
    await userEvent.click(screen.getByRole('radio', { name: 'Banners' }));
    const expected = TEMPLATES.filter((template) => template.category === 'banners');
    expect(expected.length).toBeGreaterThan(0);
    expect(screen.getAllByRole('button', { name: /^Use template/ })).toHaveLength(expected.length);
    await userEvent.click(screen.getByRole('radio', { name: 'All' }));
    expect(screen.getAllByRole('button', { name: /^Use template/ })).toHaveLength(TEMPLATES.length);
  });

  it('creates a design from the picked template and opens it', async () => {
    renderScreen(<TemplatesPage />);
    const first = TEMPLATES[0];
    await userEvent.click(
      screen.getByRole('button', { name: `Use template ${first?.name ?? ''}` }),
    );
    await waitFor(() => {
      expect(screen.getByTestId('location').textContent).toMatch(/^\/edit\//);
    });
    expect((await listProjects()).projects.map((project) => project.name)).toEqual([
      first?.content.name,
    ]);
  });
});
