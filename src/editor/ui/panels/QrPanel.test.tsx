import { screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it } from 'vitest';
import { renderWithProviders } from '../../../test/renderWithProviders';
import { createDocumentContent, createQrElement } from '../../factories';
import { createEditorStore } from '../../state/editorStore';
import { EditorStoreProvider } from '../../state/EditorStoreProvider';
import { useSelectedElement } from '../useSelected';
import { QrPanel } from './QrPanel';

function Harness() {
  const element = useSelectedElement();
  return element?.type === 'qr' ? <QrPanel element={element} /> : null;
}

function setup() {
  const store = createEditorStore(
    'p',
    createDocumentContent({ kind: 'strip', lengthDots: 600 }, 'T'),
  );
  store.getState().addElement(createQrElement({ width: 384, height: 600 }));
  renderWithProviders(
    <EditorStoreProvider store={store}>
      <Harness />
    </EditorStoreProvider>,
  );
  return store;
}

function qr(store: ReturnType<typeof setup>) {
  const element = store.getState().content.elements[0];
  if (element?.type !== 'qr') throw new Error('expected a QR element');
  return element;
}

describe('QrPanel', () => {
  it('asks for content while the code is empty', () => {
    setup();
    expect(screen.getByRole('status')).toHaveTextContent('Add content');
  });

  it('writes typed content to the store and judges the size', async () => {
    const store = setup();
    await userEvent.type(screen.getByLabelText('Link'), 'https://example.com');
    expect(qr(store).content).toEqual({ kind: 'url', url: 'https://example.com' });
    expect(screen.getByRole('status')).toHaveTextContent('Scans at this size');
  });

  it('warns when the code is too small to scan', async () => {
    const store = setup();
    await userEvent.type(screen.getByLabelText('Link'), 'https://example.com');
    store.getState().updateElement(qr(store).id, { size: 40 });
    expect(await screen.findByText(/Too small to scan/)).toBeInTheDocument();
  });

  it('switches the content type and shows its fields', async () => {
    const store = setup();
    await userEvent.click(screen.getByRole('tab', { name: 'Wi-Fi' }));
    expect(qr(store).content.kind).toBe('wifi');
    await userEvent.type(screen.getByLabelText('Network name'), 'Home');
    expect(qr(store).content).toMatchObject({ kind: 'wifi', ssid: 'Home' });
  });

  it('changes the dot style', async () => {
    const store = setup();
    await userEvent.click(screen.getByRole('button', { name: 'Round dots' }));
    expect(qr(store).style.dotType).toBe('dots');
  });

  it('offers to remove a logo that is set', async () => {
    const store = setup();
    store.getState().updateElement(qr(store).id, {
      style: { ...qr(store).style, logoAssetId: 'b'.repeat(64) },
    });
    expect(await screen.findByRole('button', { name: 'Remove logo' })).toBeInTheDocument();
  });
});
