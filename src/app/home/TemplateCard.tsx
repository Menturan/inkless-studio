import { Box, Stack, Text, UnstyledButton } from '@mantine/core';
import { IconQrcode } from '@tabler/icons-react';
import type { Template } from '../../document/schema';
import { SymbolGlyph } from '../../features/symbols/SymbolGlyph';
import { pageSizeDots } from '../../media/geometry';
import { SURFACES } from '../../theme';
import { previewSymbol, previewTexts } from './templatePreview';
import { templateSize } from './templateSize';

const SHADOW = '0 1px 2px rgba(20,20,20,0.08), 0 6px 16px rgba(20,20,20,0.06)';
const PREVIEW_HEIGHT = 132;
const ROUND_PREVIEW_SIZE = 104;

interface TemplateCardProps {
  template: Template;
  onPick: (template: Template) => void;
  /** Card width in px; omit to fill the parent. */
  width?: number;
}

/** The paper box of a card: the label's real proportions, a circle, or the top of a strip. */
function paperStyle(template: Template): {
  round: boolean;
  width: number | string;
  height?: number;
  aspectRatio?: string;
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
    aspectRatio: `${String(page.width)} / ${String(page.height)}`,
  };
}

/** A template as a small paper card: its label shape, first lines of text and a symbol. */
export function TemplateCard({ template, onPick, width }: TemplateCardProps) {
  const { format, elements } = template.content;
  const paper = paperStyle(template);
  const symbol = previewSymbol(template);
  const hasQr = elements.some((element) => element.type === 'qr');
  return (
    <UnstyledButton
      onClick={() => {
        onPick(template);
      }}
      aria-label={`Use template ${template.name}`}
      style={{ width, flex: width === undefined ? undefined : `0 0 ${String(width)}px` }}
    >
      <Stack gap={8}>
        <Box h={PREVIEW_HEIGHT} style={{ display: 'grid', placeItems: 'center' }}>
          <Box
            bg={SURFACES.card}
            p={paper.round ? 8 : 10}
            style={{
              boxShadow: SHADOW,
              overflow: 'hidden',
              display: 'flex',
              flexDirection: 'column',
              alignItems: paper.round ? 'center' : 'stretch',
              justifyContent: paper.round ? 'center' : 'flex-start',
              gap: 3,
              borderRadius: paper.round ? '50%' : 8,
              width: paper.width,
              height: paper.height,
              aspectRatio: paper.aspectRatio,
              maxHeight: '100%',
              textAlign: paper.round ? 'center' : 'left',
            }}
          >
            {symbol !== undefined && <SymbolGlyph drawing={symbol} size={22} />}
            {previewTexts(template).map((line, index) => (
              <Text
                key={index}
                fz={index === 0 ? 13 : 10}
                fw={line.bold || index === 0 ? 700 : 400}
                lh={1.15}
                lineClamp={1}
                style={{ fontFamily: `'${line.fontFamily}', sans-serif` }}
              >
                {line.text}
              </Text>
            ))}
            {hasQr && <IconQrcode size={32} aria-hidden />}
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
