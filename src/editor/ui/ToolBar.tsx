import { FileButton, SimpleGrid, UnstyledButton } from '@mantine/core';
import {
  IconLine,
  IconPhoto,
  IconQrcode,
  IconShape,
  IconStar,
  IconStack2,
  IconTypography,
} from '@tabler/icons-react';
import type { ReactNode } from 'react';
import type { ElementType } from '../../document/schema';
import { SURFACES } from '../../theme';
import type { ToolActions } from './useToolActions';

interface ToolBarProps {
  actions: ToolActions;
  /** The type of the selected element, to highlight its tool. */
  activeType: ElementType | undefined;
  /** Opens the symbol picker. */
  onSymbol: () => void;
  /** Mobile bar only: opens the layers sheet. */
  onLayers?: () => void;
  layersOpen?: boolean;
  variant: 'bar' | 'grid';
}

function ToolButton({
  label,
  icon,
  active,
  variant,
  onClick,
}: {
  label: string;
  icon: ReactNode;
  active: boolean;
  variant: 'bar' | 'grid';
  onClick: () => void;
}) {
  const grid = variant === 'grid';
  return (
    <UnstyledButton
      onClick={onClick}
      aria-label={label}
      style={{
        minHeight: grid ? 60 : 52,
        borderRadius: 12,
        display: 'flex',
        flexDirection: 'column',
        alignItems: 'center',
        justifyContent: 'center',
        gap: grid ? 4 : 3,
        fontSize: grid ? 12 : 11,
        fontWeight: active ? 600 : 500,
        color: active ? SURFACES.selection : grid ? '#141414' : '#3F3C37',
        background: active ? '#EEF1FD' : grid ? SURFACES.card : 'transparent',
        border: grid ? `1px solid ${active ? SURFACES.selection : SURFACES.line}` : 'none',
      }}
    >
      {icon}
      {label}
    </UnstyledButton>
  );
}

/** Add-element tools: a bottom bar on mobile, a grid in the desktop side panel. */
export function ToolBar({
  actions,
  activeType,
  onSymbol,
  onLayers,
  layersOpen = false,
  variant,
}: ToolBarProps) {
  const iconSize = variant === 'grid' ? 22 : 22;
  const bar = variant === 'bar';
  return (
    <SimpleGrid
      component="nav"
      aria-label="Add"
      cols={bar ? 7 : 3}
      spacing={bar ? 0 : 6}
      style={
        bar
          ? {
              background: SURFACES.card,
              borderTop: '1px solid #EEEBE5',
              padding: '6px 6px calc(10px + env(safe-area-inset-bottom, 0px))',
            }
          : undefined
      }
    >
      <ToolButton
        label="Text"
        variant={variant}
        active={activeType === 'text'}
        icon={<IconTypography size={iconSize} />}
        onClick={actions.addText}
      />
      <FileButton
        accept="image/*"
        onChange={(file) => {
          void actions.addImage(file);
        }}
      >
        {(props) => (
          <ToolButton
            label="Image"
            variant={variant}
            active={activeType === 'image'}
            icon={<IconPhoto size={iconSize} />}
            onClick={props.onClick}
          />
        )}
      </FileButton>
      <ToolButton
        label="Symbol"
        variant={variant}
        active={activeType === 'symbol'}
        icon={<IconStar size={iconSize} />}
        onClick={onSymbol}
      />
      <ToolButton
        label="QR"
        variant={variant}
        active={activeType === 'qr'}
        icon={<IconQrcode size={iconSize} />}
        onClick={actions.addQr}
      />
      <ToolButton
        label="Shape"
        variant={variant}
        active={activeType === 'shape'}
        icon={<IconShape size={iconSize} />}
        onClick={actions.addShape}
      />
      <ToolButton
        label="Line"
        variant={variant}
        active={activeType === 'line'}
        icon={<IconLine size={iconSize} />}
        onClick={actions.addLine}
      />
      {bar && onLayers && (
        <ToolButton
          label="Layers"
          variant={variant}
          active={layersOpen}
          icon={<IconStack2 size={iconSize} />}
          onClick={onLayers}
        />
      )}
    </SimpleGrid>
  );
}
