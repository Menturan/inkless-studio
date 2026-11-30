import { screen } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { App } from './App';
import { setUpScreenTest } from './app/testUtils';
import { renderWithProviders } from './test/renderWithProviders';

vi.mock('./editor/EditorPage', () => ({
  EditorPage: ({ documentId }: { documentId: string }) => <div>Editor for {documentId}</div>,
}));

setUpScreenTest();

afterEach(() => {
  window.location.hash = '';
});

describe('App', () => {
  it('shows Home with the app title', () => {
    renderWithProviders(<App />);
    expect(screen.getByRole('heading', { level: 1, name: 'Inkless Studio' })).toBeInTheDocument();
  });

  it('sends an unknown route to Home', () => {
    window.location.hash = '#/nowhere';
    renderWithProviders(<App />);
    expect(screen.getByRole('heading', { level: 1, name: 'Inkless Studio' })).toBeInTheDocument();
    expect(window.location.hash).toBe('#/');
  });

  it.each([
    ['#/templates', 'Templates'],
    ['#/settings', 'Settings'],
    ['#/settings/rolls/new', 'New roll'],
  ])('opens %s', async (hash, title) => {
    window.location.hash = hash;
    renderWithProviders(<App />);
    expect(await screen.findByRole('heading', { level: 1, name: title })).toBeInTheDocument();
  });

  it('opens the editor for a design', async () => {
    window.location.hash = '#/edit/abc';
    renderWithProviders(<App />);
    expect(await screen.findByText('Editor for abc')).toBeInTheDocument();
  });
});
