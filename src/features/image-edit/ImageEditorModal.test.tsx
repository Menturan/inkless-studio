import { screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { createImageElement } from '../../editor/factories';
import { createRasterServiceImpl } from '../../raster';
import { renderWithProviders } from '../../test/renderWithProviders';
import { ImageEditorModal } from './ImageEditorModal';
import type { PreviewService } from './previewService';

vi.mock('./imageSource', () => ({
  loadAssetBitmap: () => Promise.resolve({ width: 400, height: 200 }),
  drawImageSource: (_bitmap: unknown, spec: { width: number; height: number }) => ({
    width: spec.width,
    height: spec.height,
  }),
  canvasToRgba: (canvas: { width: number; height: number }) => ({
    width: canvas.width,
    height: canvas.height,
    data: new Uint8ClampedArray(canvas.width * canvas.height * 4).fill(200),
  }),
  rgbaToCanvas: (image: { width: number; height: number }) => ({
    width: image.width,
    height: image.height,
    getContext: () => null,
  }),
}));
vi.mock('../../storage', () => ({
  getImageUrl: () => Promise.resolve({ url: 'blob:test', revoke: () => undefined }),
}));
vi.mock('react-easy-crop', () => ({ default: () => <div data-testid="cropper" /> }));

const element = createImageElement({
  assetId: 'a'.repeat(64),
  naturalWidth: 400,
  naturalHeight: 200,
  pageWidth: 384,
  pageHeight: 500,
});

function setup() {
  const impl = createRasterServiceImpl();
  const previewImage = vi.fn((...args: Parameters<PreviewService['previewImage']>) =>
    impl.previewImage(...args),
  );
  const service: PreviewService = { previewImage };
  const onCancel = vi.fn();
  const onDone = vi.fn();
  renderWithProviders(
    <ImageEditorModal
      element={element}
      previewService={service}
      onCancel={onCancel}
      onDone={onDone}
    />,
  );
  return { previewImage, onCancel, onDone };
}

describe('ImageEditorModal', () => {
  beforeEach(() => {
    vi.spyOn(console, 'error').mockImplementation(() => undefined);
  });

  it('previews the exact print at the element size', async () => {
    const { previewImage } = setup();
    await waitFor(() => {
      expect(previewImage).toHaveBeenCalled();
    });
    const rgba = previewImage.mock.calls[0]?.[0];
    expect(rgba).toMatchObject({ width: 384, height: 192 });
    expect(screen.getByText('exact print · 1-bit')).toBeInTheDocument();
  });

  it('Cancel discards the changes', async () => {
    const { onCancel, onDone } = setup();
    await userEvent.click(screen.getByRole('tab', { name: 'Flip' }));
    await userEvent.click(screen.getByRole('button', { name: 'Flip horizontally' }));
    await userEvent.click(screen.getByRole('button', { name: 'Cancel' }));
    expect(onCancel).toHaveBeenCalled();
    expect(onDone).not.toHaveBeenCalled();
  });

  it('Done hands back the edited element once', async () => {
    const { onDone } = setup();
    await userEvent.click(screen.getByRole('tab', { name: 'Flip' }));
    await userEvent.click(screen.getByRole('button', { name: 'Flip horizontally' }));
    await userEvent.click(screen.getByRole('tab', { name: 'Dither' }));
    await userEvent.click(screen.getByRole('button', { name: 'Bayer 4×4' }));
    await userEvent.click(screen.getByRole('button', { name: 'Done' }));
    expect(onDone).toHaveBeenCalledTimes(1);
    expect(onDone).toHaveBeenCalledWith(
      expect.objectContaining({ id: element.id, flipX: true, dither: 'bayer4' }),
    );
  });

  it('shows a threshold slider only for threshold-based algorithms', async () => {
    setup();
    await userEvent.click(screen.getByRole('tab', { name: 'Dither' }));
    expect(screen.queryByText('Threshold', { selector: 'span' })).not.toBeInTheDocument();
    await userEvent.click(screen.getByRole('button', { name: 'Halftone' }));
    expect(screen.getByText('Threshold', { selector: 'span' })).toBeInTheDocument();
  });

  it('shows the crop tool on the Crop tab', async () => {
    setup();
    await userEvent.click(screen.getByRole('tab', { name: 'Crop' }));
    expect(await screen.findByTestId('cropper')).toBeInTheDocument();
  });
});
