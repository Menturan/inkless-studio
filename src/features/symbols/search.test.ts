import { describe, expect, it } from 'vitest';
import { filterEmoji, filterIcons } from './search';
import type { EmojiEntry, IconEntry } from './types';

function icon(name: string, category: string, tags: string[], hasFilled = false): IconEntry {
  return {
    name,
    label: name,
    category,
    search: [name.replaceAll('-', ' '), ...tags].join(' ').toLowerCase(),
    hasFilled,
  };
}

const ICONS = [
  icon('package', 'Design', ['box', 'parcel']),
  icon('box-margin', 'Design', ['spacing']),
  icon('box', 'Design', ['package', 'cube'], true),
  icon('apple', 'Food', ['fruit']),
  icon('snowflake', 'Weather', ['snow', 'cold'], true),
];

describe('filterIcons', () => {
  it('returns everything for an empty query, the browsing categories first', () => {
    expect(filterIcons(ICONS, '  ', 'all', false).map((i) => i.name)).toEqual([
      'apple',
      'snowflake',
      'package',
      'box-margin',
      'box',
    ]);
  });

  it('matches names and tags, case-insensitive, with every word', () => {
    expect(filterIcons(ICONS, 'SNOW', 'all', false).map((i) => i.name)).toEqual(['snowflake']);
    expect(filterIcons(ICONS, 'cube package', 'all', false).map((i) => i.name)).toEqual(['box']);
    expect(filterIcons(ICONS, 'cube heart', 'all', false)).toEqual([]);
  });

  it('puts the exact name first, then name matches, then tag matches', () => {
    expect(filterIcons(ICONS, 'box', 'all', false).map((i) => i.name)).toEqual([
      'box',
      'box-margin',
      'package',
    ]);
  });

  it('filters by the friendly category and by filled', () => {
    expect(filterIcons(ICONS, '', 'food', false).map((i) => i.name)).toEqual(['apple']);
    expect(filterIcons(ICONS, '', 'weather', false).map((i) => i.name)).toEqual(['snowflake']);
    expect(filterIcons(ICONS, '', 'all', true).map((i) => i.name)).toEqual(['snowflake', 'box']);
  });
});

describe('filterEmoji', () => {
  const emoji: EmojiEntry[] = [
    { unicode: '🔥', label: 'fire', group: 8, search: 'fire flame hot' },
    { unicode: '😀', label: 'grinning face', group: 0, search: 'grinning face happy' },
  ];

  it('filters by words and group', () => {
    expect(filterEmoji(emoji, 'HOT flame', null).map((e) => e.unicode)).toEqual(['🔥']);
    expect(filterEmoji(emoji, '', 0).map((e) => e.unicode)).toEqual(['😀']);
    expect(filterEmoji(emoji, 'fire', 0)).toEqual([]);
  });
});
