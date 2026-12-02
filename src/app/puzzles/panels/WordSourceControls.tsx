import { SegmentedControl, Select, Stack, Text, Textarea } from '@mantine/core';
import type { ReactNode } from 'react';
import { WORD_SOURCES, type WordSourceSettings } from '../../../puzzles/words/settings';
import { TOPIC_NAMES, WORD_TOPICS, type WordTopic } from '../../../puzzles/words/topics';

const LANGUAGES = [
  { value: 'sv', label: 'Svenska' },
  { value: 'en', label: 'English' },
] as const;

const SOURCE_LABELS = { 'built-in': 'Built-in', mine: 'My words' } as const;

export function Field({ label, children }: { label: string; children: ReactNode }) {
  return (
    <Stack gap={6}>
      <Text fw={600} size="xs" component="span">
        {label}
      </Text>
      {children}
    </Stack>
  );
}

interface Props<S extends WordSourceSettings> {
  settings: S;
  onChange: (next: S) => void;
  /** Label of the "my words" box. */
  ownLabel: string;
  /** The helper line under the box (how many words were understood). */
  ownHelper: string;
  ownPlaceholder?: string;
}

/** Words (built-in or mine), language, topic and the own-words box, shared by the word puzzles. */
export function WordSourceControls<S extends WordSourceSettings>({
  settings,
  onChange,
  ownLabel,
  ownHelper,
  ownPlaceholder,
}: Props<S>) {
  return (
    <>
      <Field label="Words">
        <SegmentedControl
          aria-label="Words"
          fullWidth
          value={settings.words}
          data={WORD_SOURCES.map((value) => ({ value, label: SOURCE_LABELS[value] }))}
          onChange={(value) => {
            const words = WORD_SOURCES.find((candidate) => candidate === value);
            if (words !== undefined) onChange({ ...settings, words });
          }}
        />
      </Field>
      <Field label="Language">
        <SegmentedControl
          aria-label="Language"
          fullWidth
          value={settings.language}
          data={LANGUAGES.map((language) => ({ ...language }))}
          onChange={(value) => {
            const language = LANGUAGES.find((candidate) => candidate.value === value)?.value;
            if (language !== undefined) onChange({ ...settings, language });
          }}
        />
      </Field>
      {settings.words === 'built-in' ? (
        <Select
          label="Topic"
          allowDeselect={false}
          value={settings.topic}
          data={WORD_TOPICS.map((topic) => ({ value: topic, label: TOPIC_NAMES[topic].en }))}
          onChange={(value) => {
            const topic = WORD_TOPICS.find(
              (candidate): candidate is WordTopic => candidate === value,
            );
            if (topic !== undefined) onChange({ ...settings, topic });
          }}
          styles={{ label: { fontWeight: 600, fontSize: 'var(--mantine-font-size-xs)' } }}
        />
      ) : (
        <Textarea
          label={ownLabel}
          description={ownHelper}
          placeholder={ownPlaceholder}
          rows={6}
          resize="vertical"
          maxLength={4000}
          value={settings.ownWords}
          onChange={(event) => {
            onChange({ ...settings, ownWords: event.currentTarget.value });
          }}
          styles={{ label: { fontWeight: 600, fontSize: 'var(--mantine-font-size-xs)' } }}
        />
      )}
    </>
  );
}
