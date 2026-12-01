import { Drawer, Group, Modal, Stack, Text, TextInput, UnstyledButton } from '@mantine/core';
import { useMediaQuery } from '@mantine/hooks';
import { IconCheck, IconSearch } from '@tabler/icons-react';
import { useEffect, useMemo, useRef, useState } from 'react';
import { FONT_CATALOGUE, type FontCategory, type FontEntry } from '../../../fonts/catalogue';
import { ensureFontsLoaded } from '../../../fonts/load';
import {
  CATEGORY_LABELS,
  CATEGORY_ORDER,
  searchFonts,
  sortedForPicker,
  type FontSection,
} from '../../../fonts/pickerOrder';
import { pickerSampleText } from '../../../fonts/sampleText';
import { SURFACES } from '../../../theme';

const DESKTOP_SHEET_QUERY = '(min-width: 48em)';
const SELECTED_BACKGROUND = '#EEF1FD';
const SELECTED_COLOR = '#1F37B0';

type CategoryFilter = 'all' | FontCategory;

interface FontPickerProps {
  opened: boolean;
  /** The family in use; highlighted in the list. */
  current: string;
  onPick: (family: string) => void;
  onClose: () => void;
}

/** Fonts in the best section are shown bold, as they are meant to be printed. */
function previewWeight(font: FontEntry, sectionId: FontSection['id']): number {
  return sectionId === 'best' && font.weights.includes(700) ? 700 : 400;
}

/** Whether the element has been on screen (or there is no way to tell, as in tests). */
function useSeen<T extends Element>() {
  const ref = useRef<T>(null);
  const [seen, setSeen] = useState(typeof IntersectionObserver === 'undefined');
  useEffect(() => {
    const node = ref.current;
    if (seen || node === null) return;
    const observer = new IntersectionObserver(
      (entries) => {
        if (entries.some((entry) => entry.isIntersecting)) {
          setSeen(true);
          observer.disconnect();
        }
      },
      { rootMargin: '200px' },
    );
    observer.observe(node);
    return () => {
      observer.disconnect();
    };
  }, [seen]);
  return { ref, seen };
}

function FontRow({
  font,
  sectionId,
  selected,
  sample,
  onPick,
}: {
  font: FontEntry;
  sectionId: FontSection['id'];
  selected: boolean;
  sample: string;
  onPick: (family: string) => void;
}) {
  const { ref, seen } = useSeen<HTMLButtonElement>();
  const [ready, setReady] = useState(false);
  const weight = previewWeight(font, sectionId);
  useEffect(() => {
    if (!seen) return;
    let cancelled = false;
    ensureFontsLoaded([font.family], [weight === 700 ? 'bold' : 'normal'])
      .then(() => {
        if (!cancelled) setReady(true);
      })
      .catch((error: unknown) => {
        console.error(error);
      });
    return () => {
      cancelled = true;
    };
  }, [seen, font.family, weight]);

  return (
    <UnstyledButton
      ref={ref}
      aria-pressed={selected}
      onClick={() => {
        onPick(font.family);
      }}
      style={{
        minHeight: 52,
        width: '100%',
        padding: '4px 10px',
        borderBottom: '1px solid #EEEBE5',
        borderRadius: selected ? 10 : 0,
        background: selected ? SELECTED_BACKGROUND : 'transparent',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'space-between',
        gap: 12,
        textAlign: 'left',
      }}
    >
      <span
        style={{
          fontFamily: ready ? `"${font.family}", system-ui, sans-serif` : 'system-ui, sans-serif',
          fontWeight: weight,
          fontSize: 20,
          lineHeight: 1.15,
          overflowWrap: 'anywhere',
        }}
      >
        {sample}
      </span>
      <span
        style={{
          display: 'flex',
          flexDirection: 'column',
          alignItems: 'flex-end',
          gap: 2,
          flexShrink: 0,
        }}
      >
        <span
          style={{
            display: 'flex',
            alignItems: 'center',
            gap: 6,
            fontSize: 12,
            fontWeight: selected ? 600 : 400,
            color: selected ? SELECTED_COLOR : SURFACES.muted,
          }}
        >
          {font.label}
          {selected && <IconCheck size={16} stroke={2.4} aria-label="Selected" />}
        </span>
        {font.tip !== null && (
          <span style={{ fontSize: 10, color: SURFACES.muted }}>{font.tip}</span>
        )}
      </span>
    </UnstyledButton>
  );
}

function CategoryChip({
  label,
  active,
  onSelect,
}: {
  label: string;
  active: boolean;
  onSelect: () => void;
}) {
  return (
    <UnstyledButton
      aria-pressed={active}
      onClick={onSelect}
      style={{
        minHeight: 34,
        padding: '0 14px',
        borderRadius: 17,
        border: active ? 'none' : `1px solid ${SURFACES.line}`,
        background: active ? '#141414' : '#FFFFFF',
        color: active ? SURFACES.paper : '#141414',
        fontSize: 13,
        fontWeight: active ? 600 : 400,
        whiteSpace: 'nowrap',
      }}
    >
      {label}
    </UnstyledButton>
  );
}

function PickerBody({
  current,
  onPick,
  height,
}: {
  current: string;
  onPick: (family: string) => void;
  height: string;
}) {
  const [query, setQuery] = useState('');
  const [category, setCategory] = useState<CategoryFilter>('all');
  const sample = pickerSampleText(typeof navigator === 'undefined' ? '' : navigator.language);
  const sections = useMemo(() => {
    const matching = searchFonts(FONT_CATALOGUE, query);
    const all = sortedForPicker(matching);
    return category === 'all' ? all : all.filter((section) => section.id === category);
  }, [query, category]);

  return (
    <Stack gap="sm" style={{ height }}>
      <TextInput
        aria-label="Search fonts"
        placeholder={`Search ${String(FONT_CATALOGUE.length)} fonts`}
        leftSection={<IconSearch size={18} />}
        value={query}
        onChange={(event) => {
          setQuery(event.currentTarget.value);
        }}
        size="md"
      />
      <Group gap={8} wrap="nowrap" style={{ overflowX: 'auto', flexShrink: 0 }}>
        <CategoryChip
          label="All"
          active={category === 'all'}
          onSelect={() => {
            setCategory('all');
          }}
        />
        {CATEGORY_ORDER.map((id) => (
          <CategoryChip
            key={id}
            label={CATEGORY_LABELS[id]}
            active={category === id}
            onSelect={() => {
              setCategory(id);
            }}
          />
        ))}
      </Group>
      <div style={{ flex: 1, minHeight: 0, overflowY: 'auto' }}>
        {sections.length === 0 && (
          <Text c={SURFACES.muted} fz="sm" py="md">
            No fonts match.
          </Text>
        )}
        {sections.map((section, index) => (
          <section key={section.id} aria-label={section.title}>
            <Text
              component="h3"
              fz={11}
              fw={600}
              c={SURFACES.muted}
              m={0}
              pt={index === 0 ? 4 : 14}
              pb={6}
              style={{ letterSpacing: '0.08em', textTransform: 'uppercase' }}
            >
              {section.title}
            </Text>
            {section.fonts.map((font) => (
              <FontRow
                key={font.id}
                font={font}
                sectionId={section.id}
                selected={font.family === current}
                sample={sample}
                onPick={onPick}
              />
            ))}
          </section>
        ))}
      </div>
    </Stack>
  );
}

/** Bottom sheet (phones) or dialog (desktop) for choosing a font; the best fonts for thermal paper come first. */
export function FontPicker({ opened, current, onPick, onClose }: FontPickerProps) {
  const desktop = useMediaQuery(DESKTOP_SHEET_QUERY);
  if (desktop) {
    return (
      <Modal opened={opened} onClose={onClose} title="Font" size="md" centered>
        <PickerBody current={current} onPick={onPick} height="min(70dvh, 640px)" />
      </Modal>
    );
  }
  return (
    <Drawer
      opened={opened}
      onClose={onClose}
      position="bottom"
      size="85%"
      title="Font"
      radius="22px 22px 0 0"
      closeButtonProps={{ 'aria-label': 'Close' }}
    >
      <PickerBody current={current} onPick={onPick} height="calc(85dvh - 96px)" />
    </Drawer>
  );
}
