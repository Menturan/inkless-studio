import { Button, Center, Loader, Modal, Text, UnstyledButton } from '@mantine/core';
import { useState } from 'react';
import type { ImageElement } from '../../document/schema';
import { getRasterService } from '../../raster';
import { AdjustTab } from './AdjustTab';
import { applyImageEdits, editsOf, shownAspect, type ImageEdits } from './applyEdits';
import { BitmapCanvas } from './BitmapCanvas';
import { initialAspectId } from './cropAspect';
import { CropArea, CropOptions } from './CropTab';
import { DARK } from './darkTheme';
import { DitherTab } from './DitherTab';
import { FlipTab } from './FlipTab';
import type { PreviewService } from './previewService';
import { useDitherThumbnails } from './useDitherThumbnails';
import { useExactPreview } from './useExactPreview';
import { useImageAsset } from './useImageAsset';

type Tab = 'crop' | 'adjust' | 'dither' | 'flip';

const TABS: { id: Tab; label: string }[] = [
  { id: 'crop', label: 'Crop' },
  { id: 'adjust', label: 'Adjust' },
  { id: 'dither', label: 'Dither' },
  { id: 'flip', label: 'Flip' },
];

interface ImageEditorProps {
  element: ImageElement;
  service: PreviewService;
  onCancel: () => void;
  onDone: (element: ImageElement) => void;
}

function ImageEditor({ element, service, onCancel, onDone }: ImageEditorProps) {
  const [draft, setDraft] = useState<ImageEdits>(() => editsOf(element));
  const [tab, setTab] = useState<Tab>('adjust');
  const [aspectId, setAspectId] = useState(() => initialAspectId(element.crop));
  const { asset, failed: assetFailed } = useImageAsset(element.assetId);

  const natural = asset
    ? { width: asset.bitmap.width, height: asset.bitmap.height }
    : { width: element.width, height: element.height };
  const aspect = shownAspect(draft.crop, natural);
  const size = {
    width: Math.max(1, Math.round(element.width)),
    height: Math.max(1, Math.round(element.width / aspect)),
  };
  const patch = (change: Partial<ImageEdits>) => {
    setDraft((previous) => ({ ...previous, ...change }));
  };

  const preview = useExactPreview(asset?.bitmap ?? null, draft, size, service);
  const thumbnails = useDitherThumbnails(
    asset?.bitmap ?? null,
    draft,
    aspect,
    service,
    tab === 'dither',
  );

  return (
    <div
      style={{
        display: 'flex',
        flexDirection: 'column',
        height: '100dvh',
        background: DARK.ground,
        color: DARK.active,
      }}
    >
      <header
        style={{
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          padding: '14px 12px',
          paddingTop: 'calc(14px + env(safe-area-inset-top, 0px))',
        }}
      >
        <UnstyledButton
          onClick={onCancel}
          style={{ minHeight: 44, padding: '0 12px', fontSize: 15, color: DARK.active }}
        >
          Cancel
        </UnstyledButton>
        <Text fw={600} fz={16} c={DARK.active}>
          Edit image
        </Text>
        <Button
          color="gray.0"
          c={DARK.activeText}
          size="md"
          disabled={assetFailed}
          onClick={() => {
            onDone(applyImageEdits(element, draft, natural));
          }}
        >
          Done
        </Button>
      </header>

      {tab === 'crop' && asset ? (
        <CropArea
          imageUrl={asset.url}
          natural={natural}
          crop={draft.crop}
          aspectId={aspectId}
          onCrop={(crop) => {
            patch({ crop });
          }}
        />
      ) : (
        <div
          style={{
            position: 'relative',
            flex: 1,
            minHeight: 160,
            margin: '4px 16px 0',
            borderRadius: 16,
            overflow: 'hidden',
            background: '#FFFFFF',
            display: 'grid',
            placeItems: 'center',
          }}
        >
          {assetFailed ? (
            <Text c="#141414" fz={14}>
              This image could not be opened.
            </Text>
          ) : preview.canvas === null ? (
            <Center>
              <Loader color="ink" size="sm" aria-label="Preparing preview" />
            </Center>
          ) : (
            <BitmapCanvas
              label="Dithered preview of the image"
              source={preview.canvas}
              style={{ maxWidth: '100%', maxHeight: '100%', objectFit: 'contain' }}
            />
          )}
          <span
            style={{
              position: 'absolute',
              right: 10,
              top: 10,
              background: 'rgba(20,20,20,0.75)',
              color: DARK.active,
              fontFamily: 'IBM Plex Mono, monospace',
              fontSize: 11,
              padding: '3px 7px',
              borderRadius: 6,
            }}
          >
            exact print · 1-bit
          </span>
        </div>
      )}

      <div
        role="tablist"
        aria-label="Tools"
        style={{ display: 'flex', gap: 6, padding: '14px 16px 8px' }}
      >
        {TABS.map(({ id, label }) => {
          const active = tab === id;
          return (
            <UnstyledButton
              key={id}
              role="tab"
              aria-selected={active}
              onClick={() => {
                setTab(id);
              }}
              style={{
                flexGrow: 1,
                minHeight: 44,
                borderRadius: 10,
                textAlign: 'center',
                fontSize: 13,
                fontWeight: active ? 600 : 500,
                background: active ? DARK.active : DARK.tab,
                color: active ? DARK.activeText : DARK.tabText,
              }}
            >
              {label}
            </UnstyledButton>
          );
        })}
      </div>

      <div style={{ overflowY: 'auto', maxHeight: '38dvh', flexShrink: 0 }}>
        {tab === 'crop' && <CropOptions aspectId={aspectId} onAspect={setAspectId} />}
        {tab === 'adjust' && (
          <AdjustTab
            adjustments={draft.adjustments}
            onChange={(adjustments) => {
              patch({ adjustments });
            }}
          />
        )}
        {tab === 'dither' && (
          <DitherTab
            dither={draft.dither}
            threshold={draft.threshold}
            thumbnails={thumbnails}
            onDither={(dither) => {
              patch({ dither });
            }}
            onThreshold={(threshold) => {
              patch({ threshold });
            }}
          />
        )}
        {tab === 'flip' && (
          <FlipTab
            flipX={draft.flipX}
            flipY={draft.flipY}
            onFlipX={(flipX) => {
              patch({ flipX });
            }}
            onFlipY={(flipY) => {
              patch({ flipY });
            }}
          />
        )}
      </div>
    </div>
  );
}

/**
 * Full-screen image editor (crop, adjust, dither, flip) for one image element; open while
 * `element` is set. Cancel discards the draft, Done hands back the edited element so the
 * caller can write it as one undo step. The preview is the exact print, made by `previewService`
 * (the raster worker unless a test passes another) at the element's real dot size.
 */
export function ImageEditorModal({
  element,
  onCancel,
  onDone,
  previewService,
}: {
  element: ImageElement | null;
  onCancel: () => void;
  onDone: (element: ImageElement) => void;
  previewService?: PreviewService;
}) {
  return (
    <Modal
      fullScreen
      opened={element !== null}
      onClose={onCancel}
      withCloseButton={false}
      padding={0}
      title="Edit image"
      styles={{
        header: { display: 'none' },
        content: { background: DARK.ground },
        body: { padding: 0 },
      }}
    >
      {element !== null && (
        <ImageEditor
          key={element.id}
          element={element}
          service={previewService ?? getRasterService()}
          onCancel={onCancel}
          onDone={onDone}
        />
      )}
    </Modal>
  );
}
