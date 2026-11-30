import Konva from 'konva';
import type { ElementSpec, NodeSpec } from './describeElement';

/** One node of an element spec as a plain Konva node (the off-screen renderer). */
export function buildNode(spec: NodeSpec): Konva.Shape | Konva.Group {
  switch (spec.kind) {
    case 'rect':
      return new Konva.Rect(spec.config);
    case 'ellipse':
      return new Konva.Ellipse(spec.config);
    case 'line':
      return new Konva.Line(spec.config);
    case 'path':
      return new Konva.Path(spec.config);
    case 'arrow':
      return new Konva.Arrow(spec.config);
    case 'text':
      return new Konva.Text(spec.config);
    case 'label': {
      const label = new Konva.Label();
      label.add(new Konva.Tag(spec.tag));
      label.add(new Konva.Text(spec.text));
      return label;
    }
    case 'image':
      return new Konva.Image(spec.config);
  }
}

export function buildElementGroup(spec: ElementSpec): Konva.Group {
  const group = new Konva.Group({ ...spec.group, id: spec.id });
  for (const node of spec.nodes) group.add(buildNode(node));
  return group;
}
