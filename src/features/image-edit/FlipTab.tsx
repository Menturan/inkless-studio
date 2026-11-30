import { Stack, UnstyledButton } from '@mantine/core';
import { IconFlipHorizontal, IconFlipVertical } from '@tabler/icons-react';
import type { ReactNode } from 'react';
import { DARK } from './darkTheme';

function FlipButton({
  label,
  pressed,
  icon,
  onToggle,
}: {
  label: string;
  pressed: boolean;
  icon: ReactNode;
  onToggle: () => void;
}) {
  return (
    <UnstyledButton
      aria-pressed={pressed}
      onClick={onToggle}
      style={{
        minHeight: 52,
        borderRadius: 12,
        display: 'flex',
        alignItems: 'center',
        gap: 12,
        padding: '0 16px',
        fontSize: 15,
        background: pressed ? DARK.active : DARK.tab,
        color: pressed ? DARK.activeText : DARK.tabText,
      }}
    >
      {icon}
      {label}
    </UnstyledButton>
  );
}

export function FlipTab({
  flipX,
  flipY,
  onFlipX,
  onFlipY,
}: {
  flipX: boolean;
  flipY: boolean;
  onFlipX: (flip: boolean) => void;
  onFlipY: (flip: boolean) => void;
}) {
  return (
    <Stack gap={10} p="8px 16px 20px">
      <FlipButton
        label="Flip horizontally"
        pressed={flipX}
        icon={<IconFlipHorizontal size={22} />}
        onToggle={() => {
          onFlipX(!flipX);
        }}
      />
      <FlipButton
        label="Flip vertically"
        pressed={flipY}
        icon={<IconFlipVertical size={22} />}
        onToggle={() => {
          onFlipY(!flipY);
        }}
      />
    </Stack>
  );
}
