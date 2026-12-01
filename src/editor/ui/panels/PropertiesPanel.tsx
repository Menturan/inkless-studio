import { Stack, Title } from '@mantine/core';
import type { DocElement } from '../../../document/schema';
import type { Box } from '../../state/elementOps';
import { CommonControls } from './CommonControls';
import { ImagePanel } from './ImagePanel';
import { LinePanel } from './LinePanel';
import { PagePanel } from './PagePanel';
import { QrPanel } from './QrPanel';
import { ShapePanel } from './ShapePanel';
import { SymbolPanel } from './SymbolPanel';
import { TextPanel } from './TextPanel';

const TITLES: Record<DocElement['type'], string> = {
  text: 'Text',
  image: 'Image',
  qr: 'QR code',
  shape: 'Shape',
  line: 'Line',
  symbol: 'Symbol',
};

function TypePanel({ element }: { element: DocElement }) {
  switch (element.type) {
    case 'text':
      return <TextPanel element={element} />;
    case 'image':
      return <ImagePanel element={element} />;
    case 'qr':
      return <QrPanel element={element} />;
    case 'shape':
      return <ShapePanel element={element} />;
    case 'line':
      return <LinePanel element={element} />;
    case 'symbol':
      return <SymbolPanel element={element} />;
  }
}

/** What to edit for the selection: the element's own controls, else the page. */
export function PropertiesPanel({
  element,
  measureElement,
  measureContent,
}: {
  element: DocElement | undefined;
  measureElement: (id: string) => Box | null;
  measureContent: () => { right: number; bottom: number } | null;
}) {
  if (element === undefined) {
    return (
      <Stack gap="md">
        <Title order={2} fz={18}>
          Page
        </Title>
        <PagePanel measureContent={measureContent} />
      </Stack>
    );
  }
  return (
    <Stack gap="lg">
      <Title order={2} fz={18}>
        {TITLES[element.type]}
      </Title>
      <TypePanel key={element.id} element={element} />
      <CommonControls element={element} measureElement={measureElement} />
    </Stack>
  );
}
