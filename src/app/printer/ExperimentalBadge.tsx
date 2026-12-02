import { Badge } from '@mantine/core';

/** Marks a printer that hasn't been tried on real hardware with Inkless Studio. */
export function ExperimentalBadge() {
  return (
    <Badge
      component="span"
      color="yellow"
      variant="light"
      size="sm"
      ml={6}
      tt="none"
      style={{ verticalAlign: 1 }}
    >
      Experimental
    </Badge>
  );
}
