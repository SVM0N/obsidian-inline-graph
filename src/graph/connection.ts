import type { Edge } from "./edge";
import type { Node } from "./node";

export class Connection {
  constructor(public source: Node, public edge: Edge, public target: Node) {}
}
