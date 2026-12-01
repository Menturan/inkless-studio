import { useMemo } from 'react';
import { Anchor, Group, ScrollArea, Stack } from '@mantine/core';
import { Link } from 'react-router';
import type { Template } from '../../document/schema';
import { currentTemplateLocale } from '../../templates/locale';
import { templatesFor } from '../../templates';
import { ROUTES } from '../routes';
import { SectionLabel } from '../ui/SectionLabel';
import { TemplateCard } from './TemplateCard';
import { useTemplateFonts } from './useTemplateFonts';

const HOME_TEMPLATE_COUNT = 6;

/** The first templates in a horizontal row, with a link to all of them. */
export function TemplatesRow({ onPick }: { onPick: (template: Template) => void }) {
  const templates = useMemo(
    () => templatesFor(currentTemplateLocale()).slice(0, HOME_TEMPLATE_COUNT),
    [],
  );
  useTemplateFonts(templates);
  return (
    <Stack gap={12} component="section" aria-label="Templates">
      <Group justify="space-between" align="baseline">
        <SectionLabel>Templates</SectionLabel>
        <Anchor component={Link} to={ROUTES.templates} fz={14} fw={500} underline="never">
          See all
        </Anchor>
      </Group>
      <ScrollArea type="never" mx={-20}>
        <Group gap={12} wrap="nowrap" px={20}>
          {templates.map((template) => (
            <TemplateCard key={template.id} template={template} width={112} onPick={onPick} />
          ))}
        </Group>
      </ScrollArea>
    </Stack>
  );
}
