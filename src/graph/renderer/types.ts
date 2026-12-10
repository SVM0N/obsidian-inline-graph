import type { Connection, Node } from "../parser";

export interface PositionedNode {
  id: string;
  name: string;
  color: string;
  text: string;
  metadata: Readonly<Record<string, string>>;
  x: number;
  y: number;
  vx: number;
  vy: number;
  fixed: boolean;
  g: SVGGElement;
  c: SVGCircleElement;
}

export interface Link {
  s: PositionedNode;
  t: PositionedNode;
  connection: Connection;
  el: SVGLineElement;
  weightLabel: SVGTextElement | null;
}

export function positionNodes(
  nodes: readonly Node[],
  width: number,
  height: number,
): PositionedNode[] {
  return nodes.map((node, i) => {
    const angle = (2 * Math.PI * i) / nodes.length;
    return {
      id: node.id,
      name: node.name,
      color: node.color,
      text: node.text,
      metadata: node.metadata,
      x: width / 2 + Math.cos(angle) * Math.min(width, height) * 0.25,
      y: height / 2 + Math.sin(angle) * Math.min(width, height) * 0.25,
      vx: 0,
      vy: 0,
      fixed: false,
      g: document.createElementNS("http://www.w3.org/2000/svg", "g"),
      c: document.createElementNS("http://www.w3.org/2000/svg", "circle"),
    };
  });
}
