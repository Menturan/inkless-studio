import { screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { setUpScreenTest } from '../../../app/testUtils';
import { BUILT_IN_MEDIA_PROFILES } from '../../../media/presets';
import { saveMediaProfile, updateSettings } from '../../../storage';
import { renderWithProviders } from '../../../test/renderWithProviders';
import { createDocumentContent } from '../../factories';
import { createEditorStore } from '../../state/editorStore';
import { EditorStoreProvider } from '../../state/EditorStoreProvider';
import { PagePanel } from './PagePanel';
import { paperEdgeHint } from './paperEdgeHint';

setUpScreenTest();

function renderPanel(format: Parameters<typeof createDocumentContent>[0]) {
  const store = createEditorStore('p', createDocumentContent(format, 'T'));
  renderWithProviders(
    <EditorStoreProvider store={store}>
      <PagePanel measureContent={() => null} />
    </EditorStoreProvider>,
  );
}

describe('PagePanel paper', () => {
  it('shows the default roll and its edge width for a strip', async () => {
    renderPanel({ kind: 'strip', lengthDots: 600 });
    expect(await screen.findByRole('combobox', { name: 'Paper' })).toHaveValue(
      'Plain roll 57/58 mm',
    );
    expect(screen.getByText(/4\.5 mm on each side/)).toBeInTheDocument();
    expect(screen.getByText('PRINT AREA')).toBeInTheDocument();
  });

  it('shows the chosen custom roll', async () => {
    const plain = BUILT_IN_MEDIA_PROFILES.find((profile) => profile.id === 'continuous-58');
    if (plain === undefined) throw new Error('built-in roll missing');
    await saveMediaProfile({
      ...plain,
      id: 'custom-56',
      name: 'Roll 56',
      widthMm: 56,
      builtIn: false,
    });
    await updateSettings({ stripMediaProfileId: 'custom-56' });
    renderPanel({ kind: 'banner', lengthDots: 600 });
    expect(await screen.findByDisplayValue('Roll 56')).toBeInTheDocument();
    expect(screen.getByText(/4 mm on each side/)).toBeInTheDocument();
  });

  it('has no paper choice for a label', async () => {
    renderPanel({
      kind: 'label',
      mediaProfileId: 'sticker-57x25',
      widthMm: 57,
      heightMm: 25,
      shape: 'rounded',
      cornerRadiusMm: 2,
    });
    expect(await screen.findByText('LABEL ROLL')).toBeInTheDocument();
    expect(screen.queryByRole('combobox', { name: 'Paper' })).toBeNull();
  });
});

describe('paperEdgeHint', () => {
  it('names the edge width in mm', () => {
    expect(paperEdgeHint(57)).toContain('4.5 mm on each side');
    expect(paperEdgeHint(56)).toContain('4 mm on each side');
  });
  it('says there are no edges on paper no wider than the print area', () => {
    const none = 'This paper is no wider than the print area, so there are no edges.';
    expect(paperEdgeHint(48)).toBe(none);
    expect(paperEdgeHint(40)).toBe(none);
  });
});
