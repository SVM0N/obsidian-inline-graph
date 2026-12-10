import type { Edge } from "./edge";
import type { Node } from "./node";

export class Connection {
  private readonly _source: Node;
  private readonly _edge: Edge;
  private readonly _target: Node;

  constructor(source: Node, edge: Edge, target: Node) {
    this._source = source;
    this._edge = edge;
    this._target = target;
  }

  get source(): Node {
    return this._source;
  }
  get edge(): Edge {
    return this._edge;
  }
  get target(): Node {
    return this._target;
  }
}
