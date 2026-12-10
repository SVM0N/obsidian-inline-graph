import type { Connection } from "./connection";
import type { Node } from "./node";

export class Graph {
  private readonly _nodes: Node[];
  private readonly _connections: Connection[];
  private readonly _height: number | null;

  constructor(
    nodes: Node[],
    connections: Connection[],
    height: number | null = null,
  ) {
    this._nodes = nodes;
    this._connections = connections;
    this._height = height;
  }

  get nodes(): readonly Node[] {
    return this._nodes;
  }
  get connections(): readonly Connection[] {
    return this._connections;
  }
  get height(): number | null {
    return this._height;
  }
}
