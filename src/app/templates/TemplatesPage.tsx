import { Chip, Group, SimpleGrid, Stack } from '@mantine/core';
import { useState } from 'react';
import { useNavigate } from 'react-router';
import { TEMPLATE_CATEGORIES, type Template } from '../../document/schema';
import { templatesFor } from '../../templates';
import { currentTemplateLocale } from '../../templates/locale';
import { createFromTemplate } from '../designs/createDesign';
import { friendlyError } from '../errors/friendlyError';
import { TemplateCard } from '../home/TemplateCard';
import { useTemplateFonts } from '../home/useTemplateFonts';
import { showError } from '../notify';
import { editPath, ROUTES } from '../routes';
import { Page } from '../ui/Page';
import { ScreenHeader } from '../ui/ScreenHeader';

type Filter = 'all' | (typeof TEMPLATE_CATEGORIES)[number];

const FILTER_LABELS: Record<Filter, string> = {
  all: 'All',
  kitchen: 'Kitchen',
  storage: 'Storage',
  names: 'Name & address',
  shop: 'Price & QR',
  cozy: 'Cozy',
  lists: 'Lists',
  banners: 'Banners',
  photos: 'Photos',
};

function label(filter: Filter): string {
  return FILTER_LABELS[filter];
}

/** Every template, filterable by category; picking one creates a design and opens it. */
export function TemplatesPage() {
  const navigate = useNavigate();
  const [filter, setFilter] = useState<Filter>('all');
  const filters: Filter[] = ['all', ...TEMPLATE_CATEGORIES];
  const templates = templatesFor(currentTemplateLocale());
  useTemplateFonts(templates);
  const shown = templates.filter((template) => filter === 'all' || template.category === filter);

  const pick = async (template: Template) => {
    try {
      const created = await createFromTemplate(template);
      await navigate(editPath(created.id));
    } catch (error) {
      showError(friendlyError(error));
    }
  };

  return (
    <Page>
      <ScreenHeader title="Templates" backTo={ROUTES.home} />
      <Stack gap="md">
        <Chip.Group
          multiple={false}
          value={filter}
          onChange={(value) => {
            const next = filters.find((candidate) => candidate === value);
            if (next !== undefined) setFilter(next);
          }}
        >
          <Group gap={8}>
            {filters.map((candidate) => (
              <Chip key={candidate} value={candidate} variant="outline" size="md">
                {label(candidate)}
              </Chip>
            ))}
          </Group>
        </Chip.Group>
        <SimpleGrid cols={{ base: 2, xs: 3 }} spacing={16} verticalSpacing={16}>
          {shown.map((template) => (
            <TemplateCard
              key={template.id}
              template={template}
              onPick={(picked) => void pick(picked)}
            />
          ))}
        </SimpleGrid>
      </Stack>
    </Page>
  );
}
