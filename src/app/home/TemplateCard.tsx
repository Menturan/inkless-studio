import { Box, Stack, Text, UnstyledButton } from '@mantine/core';
import { IconQrcode } from '@tabler/icons-react';
import type { Template } from '../../document/schema';
import { SURFACES } from '../../theme';

const SHADOW = '0 1px 2px rgba(20,20,20,0.08), 0 6px 16px rgba(20,20,20,0.06)';
const PREVIEW_LINES = 3;

function previewLines(template: Template): { text: string; fontFamily: string }[] {
  return template.content.elements
    .filter((element) => element.type === 'text' && !element.hidden && element.text.trim() !== '')
    .slice(0, PREVIEW_LINES)
    .flatMap((element) =>
      element.type === 'text'
        ? [{ text: element.text.split('\n')[0] ?? '', fontFamily: element.fontFamily }]
        : [],
    );
}

interface TemplateCardProps {
  template: Template;
  onPick: (template: Template) => void;
  /** Card width in px; omit to fill the parent. */
  width?: number;
}

/** A template as a small paper card showing its first lines of text. */
export function TemplateCard({ template, onPick, width }: TemplateCardProps) {
  const { format, elements } = template.content;
  const round = format.kind === 'label' && format.shape === 'circle';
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
        <Box h={132} style={{ display: 'grid', placeItems: 'center' }}>
          <Box
            bg={SURFACES.card}
            p={10}
            style={{
              boxShadow: SHADOW,
              overflow: 'hidden',
              display: 'flex',
              flexDirection: 'column',
              alignItems: round ? 'center' : 'stretch',
              justifyContent: round ? 'center' : 'flex-start',
              gap: 4,
              borderRadius: round ? '50%' : 10,
              width: round ? 104 : '100%',
              height: round ? 104 : '100%',
              textAlign: round ? 'center' : 'left',
            }}
          >
            {previewLines(template).map((line, index) => (
              <Text
                key={index}
                fz={index === 0 ? 13 : 10}
                fw={index === 0 ? 700 : 400}
                lh={1.15}
                lineClamp={1}
                style={{ fontFamily: `'${line.fontFamily}', sans-serif` }}
              >
                {line.text}
              </Text>
            ))}
            {hasQr && <IconQrcode size={40} aria-hidden />}
          </Box>
        </Box>
        <Text size="sm" fw={500}>
          {template.name}
        </Text>
      </Stack>
    </UnstyledButton>
  );
}
