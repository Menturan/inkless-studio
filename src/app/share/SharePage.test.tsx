import { screen, waitFor } from '@testing-library/react';
import { StrictMode } from 'react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { listProjects } from '../../storage';
import { renderScreen, setUpScreenTest } from '../testUtils';
import { SharePage } from './SharePage';

setUpScreenTest();

function stubCaches(entries: Record<string, Blob>) {
  const cache = {
    match: (key: string) => {
      const blob = entries[key];
      return Promise.resolve(blob === undefined ? undefined : new Response(blob));
    },
    delete: vi.fn(() => Promise.resolve(true)),
  };
  vi.stubGlobal('caches', { open: () => Promise.resolve(cache) });
  return cache;
}

beforeEach(() => {
  vi.stubGlobal('createImageBitmap', () =>
    Promise.resolve({ width: 384, height: 120, close: () => undefined }),
  );
});

function renderShare(ids: string) {
  return renderScreen(
    <StrictMode>
      <SharePage />
    </StrictMode>,
    { path: '/share', route: `/share?ids=${ids}` },
  );
}

describe('SharePage', () => {
  it('imports the shared images once, opens the strip and clears the cache', async () => {
    const key = '/inkless-studio/__shared__/1-0';
    const cache = stubCaches({
      [key]: new Blob([new Uint8Array([1, 2, 3])], { type: 'image/png' }),
    });
    renderShare(encodeURIComponent(key));
    await waitFor(() => {
      expect(screen.getByTestId('location').textContent).toMatch(/^\/edit\//);
    });
    expect((await listProjects()).projects).toHaveLength(1);
    expect(cache.delete).toHaveBeenCalledWith(key);
  });

  it('explains missing shared images and links home', async () => {
    stubCaches({});
    renderShare(encodeURIComponent('/inkless-studio/__shared__/gone'));
    expect(await screen.findByRole('alert')).toHaveTextContent(
      'The shared images are gone. Share them again from the other app.',
    );
    expect(screen.getByRole('link', { name: 'Back to Home' })).toHaveAttribute('href', '/');
    expect((await listProjects()).projects).toHaveLength(0);
  });

  it('explains images that are too tall for one strip', async () => {
    vi.stubGlobal('createImageBitmap', () =>
      Promise.resolve({ width: 384, height: 70_000, close: () => undefined }),
    );
    stubCaches({ a: new Blob([new Uint8Array([1])]), b: new Blob([new Uint8Array([2])]) });
    renderShare('a,b');
    expect(await screen.findByRole('alert')).toHaveTextContent(
      'These images are too tall to fit on one strip.',
    );
  });

  it('explains a share link without images', async () => {
    renderShare('');
    expect(await screen.findByRole('alert')).toBeInTheDocument();
  });
});
