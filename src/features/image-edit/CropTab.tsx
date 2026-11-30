import { Group, UnstyledButton } from '@mantine/core';
import { useState } from 'react';
import Cropper from 'react-easy-crop';
import type { ImageElement } from '../../document/schema';
import { ASPECTS, aspectOf } from './cropAspect';
import { DARK } from './darkTheme';

type Crop = NonNullable<ImageElement['crop']>;

/** The cropper over the original picture; the result is a rectangle in source pixels. */
export function CropArea({
  imageUrl,
  natural,
  crop,
  aspectId,
  onCrop,
}: {
  imageUrl: string;
  natural: { width: number; height: number };
  crop: ImageElement['crop'];
  aspectId: string;
  /** `null` when the whole picture is kept. */
  onCrop: (crop: Crop | null) => void;
}) {
  const [position, setPosition] = useState({ x: 0, y: 0 });
  const [zoom, setZoom] = useState(1);
  return (
    <div style={{ position: 'relative', flex: 1, minHeight: 0 }}>
      <Cropper
        image={imageUrl}
        crop={position}
        zoom={zoom}
        aspect={aspectOf(aspectId, crop, natural)}
        initialCroppedAreaPixels={crop ?? undefined}
        onCropChange={setPosition}
        onZoomChange={setZoom}
        onCropComplete={(_area, pixels) => {
          const whole =
            pixels.x === 0 &&
            pixels.y === 0 &&
            pixels.width >= natural.width &&
            pixels.height >= natural.height;
          onCrop(whole ? null : pixels);
        }}
      />
    </div>
  );
}

export function CropOptions({
  aspectId,
  onAspect,
}: {
  aspectId: string;
  onAspect: (id: string) => void;
}) {
  return (
    <Group gap={6} p="10px 16px" wrap="wrap" role="group" aria-label="Crop shape">
      {ASPECTS.map((choice) => {
        const active = choice.id === aspectId;
        return (
          <UnstyledButton
            key={choice.id}
            aria-pressed={active}
            onClick={() => {
              onAspect(choice.id);
            }}
            style={{
              minHeight: 44,
              padding: '0 14px',
              borderRadius: 10,
              fontSize: 13,
              background: active ? DARK.active : DARK.tab,
              color: active ? DARK.activeText : DARK.tabText,
            }}
          >
            {choice.label}
          </UnstyledButton>
        );
      })}
    </Group>
  );
}
