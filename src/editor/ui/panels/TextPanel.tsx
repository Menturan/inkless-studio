import { ActionIcon, Button, Group, Input, SegmentedControl, Stack, Textarea } from '@mantine/core';
import {
  IconAlignCenter,
  IconAlignLeft,
  IconAlignRight,
  IconBold,
  IconChevronDown,
  IconItalic,
  IconUnderline,
} from '@tabler/icons-react';
import { useEffect, useRef, useState } from 'react';
import type { Ink, TextElement } from '../../../document/schema';
import { FONT_CATALOGUE, fontFamilyOrFallback } from '../../../fonts/catalogue';
import { useEditor, useEditorStoreApi } from '../../state/useEditor';
import { useGestureGroup } from '../useGestureGroup';
import { FontPicker } from './FontPicker';
import { NumberField, SectionLabel } from './fields';

type FontStyle = TextElement['fontStyle'];

function styleFrom(bold: boolean, italic: boolean): FontStyle {
  if (bold && italic) return 'bold italic';
  if (bold) return 'bold';
  return italic ? 'italic' : 'normal';
}

const ALIGNMENTS = [
  { value: 'left', label: 'Align left', icon: IconAlignLeft },
  { value: 'center', label: 'Align centre', icon: IconAlignCenter },
  { value: 'right', label: 'Align right', icon: IconAlignRight },
] as const;

function ToggleButton({
  label,
  pressed,
  onToggle,
  children,
}: {
  label: string;
  pressed: boolean;
  onToggle: () => void;
  children: React.ReactNode;
}) {
  return (
    <ActionIcon
      variant={pressed ? 'filled' : 'default'}
      color="ink"
      size={44}
      aria-label={label}
      aria-pressed={pressed}
      onClick={onToggle}
    >
      {children}
    </ActionIcon>
  );
}

export function TextPanel({ element }: { element: TextElement }) {
  const store = useEditorStoreApi();
  const gesture = useGestureGroup();
  const focusPending = useEditor((state) => state.textFocusPending);
  const textarea = useRef<HTMLTextAreaElement>(null);
  const [pickerOpen, setPickerOpen] = useState(false);
  useEffect(() => {
    // Also when the panel opens because of the request, not only while it is already open.
    if (!focusPending) return;
    textarea.current?.focus();
    textarea.current?.select();
    store.getState().textFocusHandled();
  }, [focusPending, store]);

  const update = (patch: Partial<Omit<TextElement, 'id' | 'type'>>) => {
    store.getState().updateElement(element.id, patch);
  };
  const bold = element.fontStyle === 'bold' || element.fontStyle === 'bold italic';
  const italic = element.fontStyle === 'italic' || element.fontStyle === 'bold italic';
  const fontFamily = fontFamilyOrFallback(element.fontFamily);
  const fontLabel = FONT_CATALOGUE.find((font) => font.family === fontFamily)?.label ?? fontFamily;

  return (
    <Stack gap="sm">
      <Textarea
        ref={textarea}
        label="Text"
        autosize
        minRows={2}
        maxRows={6}
        value={element.text}
        onFocus={gesture.onFocus}
        onBlur={gesture.onBlur}
        onChange={(event) => {
          update({ text: event.currentTarget.value });
        }}
      />
      <Group gap="xs" align="flex-end" wrap="nowrap">
        <Input.Wrapper label="Font" style={{ flexGrow: 1, minWidth: 0 }}>
          <Button
            variant="default"
            fullWidth
            justify="space-between"
            rightSection={<IconChevronDown size={16} />}
            aria-haspopup="dialog"
            aria-label={`Font: ${fontLabel}`}
            style={{ fontFamily: `"${fontFamily}"`, fontWeight: 400 }}
            onClick={() => {
              setPickerOpen(true);
            }}
          >
            {fontLabel}
          </Button>
        </Input.Wrapper>
        <NumberField
          label="Size"
          w={92}
          min={4}
          max={2000}
          value={element.fontSize}
          onCommit={(fontSize) => {
            update({ fontSize });
          }}
        />
      </Group>
      <Group gap="xs">
        <Group gap={0} wrap="nowrap">
          <ToggleButton
            label="Bold"
            pressed={bold}
            onToggle={() => {
              update({ fontStyle: styleFrom(!bold, italic) });
            }}
          >
            <IconBold size={18} />
          </ToggleButton>
          <ToggleButton
            label="Italic"
            pressed={italic}
            onToggle={() => {
              update({ fontStyle: styleFrom(bold, !italic) });
            }}
          >
            <IconItalic size={18} />
          </ToggleButton>
          <ToggleButton
            label="Underline"
            pressed={element.underline}
            onToggle={() => {
              update({ underline: !element.underline });
            }}
          >
            <IconUnderline size={18} />
          </ToggleButton>
        </Group>
        <Group gap={0} wrap="nowrap">
          {ALIGNMENTS.map(({ value, label, icon: Icon }) => (
            <ToggleButton
              key={value}
              label={label}
              pressed={element.align === value}
              onToggle={() => {
                update({ align: value });
              }}
            >
              <Icon size={18} />
            </ToggleButton>
          ))}
        </Group>
      </Group>
      <Group gap="md" align="flex-end">
        <Stack gap={4}>
          <SectionLabel>Ink</SectionLabel>
          <SegmentedControl
            aria-label="Ink"
            data={[
              { value: 'black', label: 'Black' },
              { value: 'white', label: 'White' },
            ]}
            value={element.fill}
            onChange={(fill) => {
              update({ fill: fill === 'white' ? 'white' : 'black' });
            }}
          />
        </Stack>
        <Stack gap={4}>
          <SectionLabel>Box behind</SectionLabel>
          <SegmentedControl
            aria-label="Box behind the text"
            data={[
              { value: 'none', label: 'None' },
              { value: 'black', label: 'Black' },
              { value: 'white', label: 'White' },
            ]}
            value={element.background ?? 'none'}
            onChange={(value) => {
              const background: Ink | null =
                value === 'black' ? 'black' : value === 'white' ? 'white' : null;
              update({ background });
            }}
          />
        </Stack>
      </Group>
      <Group gap="xs" grow>
        <NumberField
          label="Line height"
          min={0.5}
          max={4}
          step={0.1}
          decimalScale={2}
          value={element.lineHeight}
          onCommit={(lineHeight) => {
            update({ lineHeight });
          }}
        />
        <NumberField
          label="Letter spacing"
          min={-50}
          max={200}
          step={0.5}
          decimalScale={1}
          value={element.letterSpacing}
          onCommit={(letterSpacing) => {
            update({ letterSpacing });
          }}
        />
        {element.background !== null && (
          <NumberField
            label="Padding"
            min={0}
            max={500}
            value={element.padding}
            onCommit={(padding) => {
              update({ padding });
            }}
          />
        )}
      </Group>
      <FontPicker
        opened={pickerOpen}
        current={fontFamily}
        onPick={(family) => {
          update({ fontFamily: family });
          setPickerOpen(false);
        }}
        onClose={() => {
          setPickerOpen(false);
        }}
      />
    </Stack>
  );
}
