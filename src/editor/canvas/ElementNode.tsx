import type Konva from 'konva';
import { memo, useMemo } from 'react';
import { Group } from 'react-konva';
import type { DocElement } from '../../document/schema';
import { describeElement } from './scene/describeElement';
import { SpecNode } from './scene/SpecNode';
import { useElementPixels } from './useElementPixels';

export interface ElementNodeHandlers {
  onSelect: (id: string) => void;
  onDragStart: (id: string, node: Konva.Node) => void;
  onDragMove: (id: string, node: Konva.Node) => void;
  onDragEnd: (id: string, node: Konva.Node) => void;
  /** Double click or double tap. */
  onActivate: (id: string) => void;
}

interface ElementNodeProps {
  element: DocElement;
  /** Must be stable: the node is memoised on it. */
  handlers: ElementNodeHandlers;
}

/** One element on the editing canvas; the drawing itself comes from the shared element spec. */
export const ElementNode = memo(function ElementNode({ element, handlers }: ElementNodeProps) {
  const pixels = useElementPixels(element);
  const spec = useMemo(
    () => describeElement(element, { pixels }, { screen: true }),
    [element, pixels],
  );
  const { id } = element;
  const select = () => {
    handlers.onSelect(id);
  };
  const activate = () => {
    handlers.onActivate(id);
  };
  return (
    <Group
      id={id}
      {...spec.group}
      draggable={!element.locked}
      listening={!element.locked}
      onMouseDown={select}
      onTouchStart={select}
      onDblClick={activate}
      onDblTap={activate}
      onDragStart={(event) => {
        handlers.onDragStart(id, event.target);
      }}
      onDragMove={(event) => {
        handlers.onDragMove(id, event.target);
      }}
      onDragEnd={(event) => {
        handlers.onDragEnd(id, event.target);
      }}
    >
      {spec.nodes.map((node, index) => (
        <SpecNode key={index} spec={node} />
      ))}
    </Group>
  );
});
