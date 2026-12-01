import {
  Button,
  Group,
  ScrollArea,
  SimpleGrid,
  Stack,
  Text,
  TextInput,
  UnstyledButton,
} from '@mantine/core';
import { IconSearch } from '@tabler/icons-react';
import { useMemo, useState } from 'react';
import { EMOJI_FONT_FAMILY } from '../../fonts/stack';
import { SURFACES } from '../../theme';
import { loadEmoji } from './catalogue';
import { EMOJI_GROUPS } from './categories';
import { ChipRow } from './ChipRow';
import { filterEmoji } from './search';
import { useLoaded } from './useLoaded';

/** Emoji drawn at a time. */
export const EMOJI_PER_PAGE = 140;

/** Search, group chips and the emoji grid, in the black-and-white emoji font. */
export function EmojiTab({ onPick }: { onPick: (emoji: string) => void }) {
  const catalogue = useLoaded(loadEmoji);
  const [query, setQuery] = useState('');
  const [group, setGroup] = useState<number | null>(null);
  const [limit, setLimit] = useState(EMOJI_PER_PAGE);

  const results = useMemo(
    () => (catalogue.status === 'ready' ? filterEmoji(catalogue.data, query, group) : []),
    [catalogue, query, group],
  );
  const reset = () => {
    setLimit(EMOJI_PER_PAGE);
  };

  return (
    <Stack gap="sm" style={{ flex: 1, minHeight: 0 }}>
      <TextInput
        aria-label="Search emoji"
        placeholder="Search emoji"
        leftSection={<IconSearch size={18} />}
        size="md"
        value={query}
        onChange={(event) => {
          setQuery(event.currentTarget.value);
          reset();
        }}
      />
      <ChipRow
        label="Emoji group"
        options={EMOJI_GROUPS}
        value={group}
        onChange={(id) => {
          setGroup(id);
          reset();
        }}
      />
      <ScrollArea style={{ flex: 1, minHeight: 0 }} type="auto">
        {catalogue.status === 'loading' && <Text c={SURFACES.muted}>Loading emoji…</Text>}
        {catalogue.status === 'error' && <Text c="red">The emoji could not be loaded.</Text>}
        {catalogue.status === 'ready' && results.length === 0 && (
          <Text c={SURFACES.muted}>No emoji match.</Text>
        )}
        <Stack gap="sm" pb="sm">
          <SimpleGrid cols={7} spacing={4}>
            {results.slice(0, limit).map((emoji) => (
              <UnstyledButton
                key={emoji.unicode}
                aria-label={emoji.label}
                title={emoji.label}
                style={{
                  aspectRatio: '1',
                  display: 'grid',
                  placeItems: 'center',
                  borderRadius: 10,
                  fontSize: 26,
                  fontFamily: `'${EMOJI_FONT_FAMILY}', sans-serif`,
                  color: '#141414',
                }}
                onClick={() => {
                  onPick(emoji.unicode);
                }}
              >
                {emoji.unicode}
              </UnstyledButton>
            ))}
          </SimpleGrid>
          {results.length > limit && (
            <Group justify="center">
              <Button
                variant="default"
                onClick={() => {
                  setLimit((current) => current + EMOJI_PER_PAGE);
                }}
              >
                Show more
              </Button>
            </Group>
          )}
        </Stack>
      </ScrollArea>
      <Text fz={12} c={SURFACES.muted} ta="center">
        Goes into the selected text, or becomes a text of its own. Black and white, as the printer
        prints.
      </Text>
    </Stack>
  );
}
