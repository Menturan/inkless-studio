import { screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it } from 'vitest';
import { renderWithProviders } from '../../test/renderWithProviders';
import {
  createDocumentContent,
  createQrElement,
  createSymbolElement,
  createTextElement,
} from '../factories';
import { createEditorStore } from '../state/editorStore';
import { EditorStoreProvider } from '../state/EditorStoreProvider';
import { LayersList } from './LayersList';

const PAGE = { width: 384, height: 600 };

function setup() {
  const store = createEditorStore(
    'p',
    createDocumentContent({ kind: 'strip', lengthDots: 600 }, 'T'),
  );
  store.getState().addElement(createTextElement(PAGE, 'Lasagna'));
  store.getState().addElement(createQrElement({ width: 384, height: 600 }));
  store.getState().select([]);
  renderWithProviders(
    <EditorStoreProvider store={store}>
      <LayersList />
    </EditorStoreProvider>,
  );
  return store;
}

describe('LayersList', () => {
  it('shows the name of every layer and no controls while nothing is selected', () => {
    setup();
    expect(screen.getByRole('button', { name: 'Select Lasagna' })).toBeVisible();
    expect(screen.getAllByRole('button', { name: /^Select / })).toHaveLength(2);
    expect(screen.queryByRole('button', { name: 'Hide layer' })).toBeNull();
    expect(screen.queryByRole('button', { name: 'Move layer up' })).toBeNull();
  });

  it('shows the controls on the selected row only', async () => {
    setup();
    await userEvent.click(screen.getByRole('button', { name: 'Select Lasagna' }));
    expect(screen.getAllByRole('button', { name: 'Hide layer' })).toHaveLength(1);
    expect(screen.getAllByRole('button', { name: 'Lock layer' })).toHaveLength(1);
    expect(screen.getAllByRole('button', { name: 'Move layer up' })).toHaveLength(1);
    expect(screen.getAllByRole('button', { name: 'Move layer down' })).toHaveLength(1);
  });

  it('does not show controls on hover, so they cannot cover the name under the pointer', async () => {
    setup();
    await userEvent.hover(screen.getByRole('button', { name: 'Select Lasagna' }));
    expect(screen.queryByRole('button', { name: 'Hide layer' })).toBeNull();
  });

  it('reaches the controls with the keyboard after selecting a row', async () => {
    setup();
    await userEvent.tab();
    expect(screen.getAllByRole('button', { name: /^Select / })[0]).toHaveFocus();
    await userEvent.keyboard('{Enter}');
    await userEvent.tab();
    expect(screen.getByRole('button', { name: 'Hide layer' })).toHaveFocus();
  });

  it('keeps showing hidden and locked state when the row is not selected', async () => {
    const store = setup();
    const id = store.getState().content.elements[0]?.id ?? '';
    store.getState().toggleHidden(id);
    store.getState().toggleLocked(id);
    store.getState().select([]);
    const list = await screen.findByRole('list', { name: 'Layers' });
    expect(within(list).getByRole('img', { name: 'Hidden' })).toBeVisible();
    expect(within(list).getByRole('img', { name: 'Locked' })).toBeVisible();
  });

  it('toggles hidden from the selected row', async () => {
    const store = setup();
    await userEvent.click(screen.getByRole('button', { name: 'Select Lasagna' }));
    await userEvent.click(screen.getByRole('button', { name: 'Hide layer' }));
    expect(store.getState().content.elements[0]?.hidden).toBe(true);
    expect(screen.getByRole('button', { name: 'Show layer' })).toBeVisible();
  });
});

describe('LayersList symbols', () => {
  it('lists a symbol by its name', () => {
    const store = createEditorStore(
      'p',
      createDocumentContent({ kind: 'strip', lengthDots: 600 }, 'T'),
    );
    store.getState().addElement(
      createSymbolElement(PAGE, {
        source: 'tabler:box',
        label: 'Box',
        paths: ['M12 3l8 4.5'],
        viewBox: 24,
        mode: 'stroke',
      }),
    );
    renderWithProviders(
      <EditorStoreProvider store={store}>
        <LayersList />
      </EditorStoreProvider>,
    );
    expect(screen.getByRole('button', { name: 'Select Box' })).toBeVisible();
  });
});
