import { Box, Stack, Text, UnstyledButton } from '@mantine/core';
import { IconQrcode } from '@tabler/icons-react';
import type { Template } from '../../document/schema';
import { SymbolGlyph } from '../../features/symbols/SymbolGlyph';
import { pageSizeDots } from '../../media/geometry';
import { SURFACES } from '../../theme';
import {
  PREVIEW_SIZES,
  previewContentHeight,
  previewSymbol,
  previewTexts,
} from './templatePreview';
import { templateSize } from './templateSize';

const SHADOW = '0 1px 2px rgba(20,20,20,0.08), 0 6px 16px rgba(20,20,20,0.06)';
const PREVIEW_HEIGHT = 132;
const ROUND_PREVIEW_SIZE = 104;

interface TemplateCardProps {
  template: Template;
  onPick: (template: Template) => void;
  /**
   * Card width in px; omit to fill the parent. A wide label gets a wider card when this width
   * would make it too low for its lines.
   */
  width?: number;
}

/** The paper box of a card: the label's real proportions, a circle, or the top of a strip. */
function paperStyle(template: Template): {
  round: boolean;
  width: number | string;
  height?: number;
  minHeight?: number;
  aspectRatio?: string;
  /** Width over height of the label, for the card width a minimum height needs. */
  ratio?: number;
} {
  const { format } = template.content;
  if (format.kind === 'label' && format.shape === 'circle') {
    return { round: true, width: ROUND_PREVIEW_SIZE, aspectRatio: '1 / 1' };
  }
  if (format.kind === 'strip') return { round: false, width: '100%', height: PREVIEW_HEIGHT };
  const page = pageSizeDots(format);
  return {
    round: false,
    width: '100%',
    // A label too low for its lines (a wide label in a narrow card) grows instead of clipping.
    minHeight: Math.min(PREVIEW_HEIGHT, previewContentHeight(template)),
    aspectRatio: `${String(page.width)} / ${String(page.height)}`,
    ratio: page.width / page.height,
  };
}

/** A template as a small paper card: its label shape, first lines of text and a symbol. */
export function TemplateCard({ template, onPick, width }: TemplateCardProps) {
  const { format, elements } = template.content;
  const paper = paperStyle(template);
  const symbol = previewSymbol(template);
  const hasQr = elements.some((element) => element.type === 'qr');
  // Keep a fixed-width card's label in proportion: widen it rather than squeeze its height.
  const cardWidth =
    width === undefined || paper.ratio === undefined || paper.minHeight === undefined
      ? width
      : Math.max(width, Math.ceil(paper.minHeight * paper.ratio));
  return (
    <UnstyledButton
      onClick={() => {
        onPick(template);
      }}
      aria-label={`Use template ${template.name}`}
      style={{
        width: cardWidth,
        flex: cardWidth === undefined ? undefined : `0 0 ${String(cardWidth)}px`,
      }}
    >
      <Stack gap={8}>
        <Box h={PREVIEW_HEIGHT} style={{ display: 'grid', placeItems: 'center' }}>
          <Box
            bg={SURFACES.card}
            p={paper.round ? 8 : PREVIEW_SIZES.padding}
            style={{
              boxShadow: SHADOW,
              overflow: 'hidden',
              display: 'flex',
              flexDirection: 'column',
              alignItems: paper.round ? 'center' : 'stretch',
              justifyContent: paper.round ? 'center' : 'flex-start',
              gap: PREVIEW_SIZES.gap,
              borderRadius: paper.round ? '50%' : 8,
              width: paper.width,
              height: paper.height,
              minHeight: paper.minHeight,
              aspectRatio: paper.aspectRatio,
              maxHeight: '100%',
              textAlign: paper.round ? 'center' : 'left',
            }}
          >
            {symbol !== undefined && <SymbolGlyph drawing={symbol} size={PREVIEW_SIZES.symbol} />}
            {previewTexts(template).map((line, index) => (
              <Text
                key={index}
                fz={index === 0 ? PREVIEW_SIZES.firstLine : PREVIEW_SIZES.otherLine}
                fw={line.bold || index === 0 ? 700 : 400}
                lh={PREVIEW_SIZES.lineHeight}
                lineClamp={1}
                style={{ fontFamily: `'${line.fontFamily}', sans-serif` }}
              >
                {line.text}
              </Text>
            ))}
            {hasQr && <IconQrcode size={PREVIEW_SIZES.qr} aria-hidden />}
          </Box>
        </Box>
        <div>
          <Text size="sm" fw={500}>
            {template.name}
          </Text>
          <Text size="xs" c="dimmed">
            {templateSize(format)}
          </Text>
        </div>
      </Stack>
    </UnstyledButton>
  );
}
