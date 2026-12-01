import {
  Button,
  Group,
  ScrollArea,
  SimpleGrid,
  Stack,
  Switch,
  Text,
  TextInput,
  UnstyledButton,
} from '@mantine/core';
import { IconSearch } from '@tabler/icons-react';
import { useMemo, useState } from 'react';
import { SURFACES } from '../../theme';
import { drawIcon, loadIconNodes, loadIcons, type IconNodes } from './catalogue';
import { ICON_CATEGORIES } from './categories';
import { ChipRow } from './ChipRow';
import { filterIcons } from './search';
import { SymbolGlyph } from './SymbolGlyph';
import type { IconEntry, SymbolDrawing } from './types';
import { useLoaded, type Loaded } from './useLoaded';

/** Icons drawn at a time; more are added a page at a time so a phone stays smooth. */
export const ICONS_PER_PAGE = 120;

const CELL_STYLE = {
  aspectRatio: '1',
  borderRadius: 12,
  border: `1px solid ${SURFACES.line}`,
  background: SURFACES.card,
  display: 'grid',
  placeItems: 'center',
  color: '#141414',
} as const;

function IconGrid({
  icons,
  nodes,
  filled,
  onPick,
}: {
  icons: readonly IconEntry[];
  nodes: Loaded<IconNodes>;
  filled: boolean;
  onPick: (drawing: SymbolDrawing) => void;
}) {
  const style = filled ? 'filled' : 'outline';
  const drawings = useMemo(
    () =>
      icons.map((icon) =>
        nodes.status === 'ready' ? drawIcon(nodes.data, icon, style) : undefined,
      ),
    [icons, nodes, style],
  );
  return (
    <SimpleGrid cols={6} spacing={6}>
      {icons.map((icon, index) => {
        const drawing = drawings[index];
        return (
          <UnstyledButton
            key={icon.name}
            aria-label={icon.label}
            title={icon.label}
            style={CELL_STYLE}
            disabled={drawing === undefined}
            onClick={() => {
              if (drawing) onPick(drawing);
            }}
          >
            {drawing && <SymbolGlyph drawing={drawing} size={26} />}
          </UnstyledButton>
        );
      })}
    </SimpleGrid>
  );
}

/** Search, category chips and the icon grid. */
export function IconsTab({ onPick }: { onPick: (drawing: SymbolDrawing) => void }) {
  const catalogue = useLoaded(loadIcons);
  const [query, setQuery] = useState('');
  const [category, setCategory] = useState('all');
  const [filled, setFilled] = useState(false);
  const [limit, setLimit] = useState(ICONS_PER_PAGE);
  const style = filled ? 'filled' : 'outline';
  const nodes = useLoaded(() => loadIconNodes(style), style);

  const results = useMemo(
    () =>
      catalogue.status === 'ready' ? filterIcons(catalogue.data, query, category, filled) : [],
    [catalogue, query, category, filled],
  );
  const reset = () => {
    setLimit(ICONS_PER_PAGE);
  };

  return (
    <Stack gap="sm" style={{ flex: 1, minHeight: 0 }}>
      <TextInput
        aria-label="Search icons"
        placeholder="Search icons, e.g. box, heart, snow"
        leftSection={<IconSearch size={18} />}
        size="md"
        value={query}
        onChange={(event) => {
          setQuery(event.currentTarget.value);
          reset();
        }}
      />
      <ChipRow
        label="Icon category"
        options={ICON_CATEGORIES}
        value={category}
        onChange={(id) => {
          setCategory(id);
          reset();
        }}
      />
      <Switch
        label="Filled"
        checked={filled}
        onChange={(event) => {
          setFilled(event.currentTarget.checked);
          reset();
        }}
      />
      <ScrollArea style={{ flex: 1, minHeight: 0 }} type="auto">
        {catalogue.status === 'loading' && <Text c={SURFACES.muted}>Loading icons…</Text>}
        {catalogue.status === 'error' && <Text c="red">The icons could not be loaded.</Text>}
        {nodes.status === 'error' && <Text c="red">The icon shapes could not be loaded.</Text>}
        {catalogue.status === 'ready' && results.length === 0 && (
          <Text c={SURFACES.muted}>No icons match.</Text>
        )}
        <Stack gap="sm" pb="sm">
          <IconGrid icons={results.slice(0, limit)} nodes={nodes} filled={filled} onPick={onPick} />
          {results.length > limit && (
            <Group justify="center">
              <Button
                variant="default"
                onClick={() => {
                  setLimit((current) => current + ICONS_PER_PAGE);
                }}
              >
                Show more
              </Button>
            </Group>
          )}
        </Stack>
      </ScrollArea>
      <Text fz={12} c={SURFACES.muted} ta="center">
        Thousands of icons, printed as sharp lines
      </Text>
    </Stack>
  );
}
