import { Button, ScrollArea } from '@mantine/core';

/** A horizontally scrolling row of single-choice chips. */
export function ChipRow<T extends string | number | null>({
  label,
  options,
  value,
  onChange,
}: {
  label: string;
  options: readonly { id: T; label: string }[];
  value: T;
  onChange: (id: T) => void;
}) {
  return (
    <ScrollArea type="never" aria-label={label} style={{ flexShrink: 0 }}>
      <div role="group" aria-label={label} style={{ display: 'flex', gap: 8, paddingBottom: 2 }}>
        {options.map((option) => {
          const active = option.id === value;
          return (
            <Button
              key={String(option.id)}
              size="compact-md"
              radius="xl"
              h={34}
              px={14}
              fz={13}
              color="ink"
              variant={active ? 'filled' : 'default'}
              aria-pressed={active}
              style={{ flexShrink: 0 }}
              onClick={() => {
                onChange(option.id);
              }}
            >
              {option.label}
            </Button>
          );
        })}
      </div>
    </ScrollArea>
  );
}
