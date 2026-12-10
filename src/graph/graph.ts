import type { Connection } from "./connection";
import type { Node } from "./node";

export class Graph {
  constructor(public nodes: Node[], public connections: Connection[], public height: number | null = null) {}
}
