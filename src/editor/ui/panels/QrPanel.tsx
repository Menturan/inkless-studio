import { Group, Stack, UnstyledButton } from '@mantine/core';
import type { QrElement } from '../../../document/schema';
import { SURFACES } from '../../../theme';
import { useEditorStoreApi } from '../../state/useEditor';
import { SectionLabel } from './fields';
import { emptyContent, QR_KINDS } from './qrContentKinds';
import { QrContentFields } from './QrContentFields';
import { QrScanBadge } from './QrScanBadge';
import { QrStyleFields } from './QrStyleFields';

export function QrPanel({ element }: { element: QrElement }) {
  const store = useEditorStoreApi();
  const update = (patch: Partial<Omit<QrElement, 'id' | 'type'>>) => {
    store.getState().updateElement(element.id, patch);
  };
  return (
    <Stack gap="md">
      <Stack gap={8}>
        <SectionLabel>Content</SectionLabel>
        <Group gap={6} role="tablist" aria-label="Content type">
          {QR_KINDS.map(({ kind, label }) => {
            const active = element.content.kind === kind;
            return (
              <UnstyledButton
                key={kind}
                role="tab"
                aria-selected={active}
                onClick={() => {
                  if (!active) update({ content: emptyContent(kind) });
                }}
                style={{
                  minHeight: 44,
                  padding: '0 14px',
                  borderRadius: 8,
                  fontSize: 13,
                  fontWeight: active ? 600 : 400,
                  color: active ? '#FFFFFF' : '#141414',
                  background: active ? '#141414' : SURFACES.card,
                  border: active ? '1px solid #141414' : `1px solid ${SURFACES.line}`,
                }}
              >
                {label}
              </UnstyledButton>
            );
          })}
        </Group>
        <QrContentFields
          content={element.content}
          onChange={(content) => {
            update({ content });
          }}
        />
      </Stack>
      <QrScanBadge element={element} />
      <QrStyleFields
        style={element.style}
        onChange={(style) => {
          update({ style });
        }}
      />
    </Stack>
  );
}
