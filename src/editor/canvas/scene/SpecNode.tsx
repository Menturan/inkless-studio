import { Arrow, Ellipse, Image, Label, Line, Path, Rect, Tag, Text } from 'react-konva';
import type { NodeSpec } from './describeElement';

/** One node of an element spec as a react-konva node (the on-screen canvas). */
export function SpecNode({ spec }: { spec: NodeSpec }) {
  switch (spec.kind) {
    case 'rect':
      return <Rect {...spec.config} />;
    case 'ellipse':
      return <Ellipse {...spec.config} />;
    case 'line':
      return <Line {...spec.config} />;
    case 'path':
      return <Path {...spec.config} />;
    case 'arrow':
      return <Arrow {...spec.config} />;
    case 'text':
      return <Text {...spec.config} />;
    case 'label':
      return (
        <Label>
          <Tag {...spec.tag} />
          <Text {...spec.text} />
        </Label>
      );
    case 'image':
      return <Image {...spec.config} />;
  }
}
