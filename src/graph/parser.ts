"use strict";

import { Connection } from "./connection";
import { Edge } from "./edge";
import { Graph } from "./graph";
import { Node } from "./node";
export { Connection } from "./connection";
export { Edge } from "./edge";
export { Graph } from "./graph";
export { Node } from "./node";

/** ID-based shape used for JSON persistence; references are reconstructed on load. */
export interface SerializedGraph {
  nodes: Array<{
    id: string;
    name: string;
    color: string;
    text: string;
    metadata: Record<string, string>;
  }>;
  connections: Array<{
    sourceId: string;
    edge: { directed: boolean; weight?: number | null; metadata: Record<string, string> };
    targetId: string;
  }>;
  height: number | null;
}

export function serializeGraph(graph: Graph): SerializedGraph {
  return {
    nodes: graph.nodes.map((node) => ({
      id: node.id,
      name: node.name,
      color: node.color,
      text: node.text,
      metadata: { ...node.metadata },
    })),
    connections: graph.connections.map(({ source, edge, target }) => ({
      sourceId: source.id,
      edge: { directed: edge.directed, weight: edge.weight, metadata: { ...edge.metadata } },
      targetId: target.id,
    })),
    height: graph.height,
  };
}

export function deserializeGraph(data: SerializedGraph): Graph {
  const nodes = data.nodes.map(
    (node) =>
      new Node(node.id, node.name, node.color, node.text, { ...node.metadata }),
  );
  const byId = new Map(nodes.map((node) => [node.id, node]));
  const connections = data.connections.map(({ sourceId, edge, targetId }) => {
    const source = byId.get(sourceId);
    const target = byId.get(targetId);
    if (!source || !target)
      throw new Error("connection references an unknown node");
    return new Connection(
      source,
      new Edge(edge.directed, { ...edge.metadata }, edge.weight ?? null),
      target,
    );
  });
  return new Graph(nodes, connections, data.height);
}

/** Parses one `gr` code block into a graph. Instances keep parsing state local to a call. */
export class GrParser {
  parse(source: string): Graph {
    let height: number | null = null;
    const nl = source.indexOf("\n");
    const firstLine = nl === -1 ? source : source.slice(0, nl);
    const hm = firstLine.match(/^\s*height\s*=\s*(\d+)\s*$/);
    if (hm) {
      height = parseInt(hm[1], 10);
      source = nl === -1 ? "" : source.slice(nl + 1);
    }

    let edgePart = source;
    let metaPart = "";
    const open = source.indexOf("[");
    if (open !== -1) {
      edgePart = source.slice(0, open);
      const close = source.lastIndexOf("]");
      metaPart = source.slice(open + 1, close !== -1 ? close : source.length);
    }
    edgePart = edgePart.replace(/:\s*$/m, "");

    const rawConnections: Array<{
      sourceId: string;
      directed: boolean;
      targetId: string;
      weight: number | null;
    }> = [];
    const ids = new Set<string>();
    const edgeRe = /([A-Za-z0-9_]+)\s*(->|-)\s*([A-Za-z0-9_]+)(?:\s*\(\s*([+-]?(?:\d+(?:\.\d*)?|\.\d+))\s*\))?/g;
    let m: RegExpExecArray | null;
    while ((m = edgeRe.exec(edgePart))) {
      rawConnections.push({
        sourceId: m[1],
        directed: m[2] === "->",
        targetId: m[3],
        weight: m[4] === undefined ? null : Number(m[4]),
      });
      ids.add(m[1]);
      ids.add(m[3]);
    }

    const meta: Record<string, Record<string, string>> = {};
    const metaRe = /([A-Za-z0-9_]+)\s*:\s*\{([^}]*)\}/g;
    while ((m = metaRe.exec(metaPart))) {
      const props: Record<string, string> = {};
      const propRe = /([A-Za-z0-9_]+)\s*=\s*"([^"]*)"/g;
      let p: RegExpExecArray | null;
      while ((p = propRe.exec(m[2]))) props[p[1]] = p[2];
      meta[m[1]] = props;
      ids.add(m[1]);
    }

    if (ids.size === 0) throw new Error("no nodes found");
    const nodes = [...ids].map(
      (id) =>
        new Node(
          id,
          meta[id]?.name || id,
          meta[id]?.color || "",
          meta[id]?.text || "",
          { ...(meta[id] || {}) },
        ),
    );
    const byId = new Map(nodes.map((node) => [node.id, node]));
    const connections = rawConnections.map(
      ({ sourceId, directed, targetId, weight }) =>
        new Connection(
          byId.get(sourceId)!,
          new Edge(directed, {}, weight),
          byId.get(targetId)!,
        ),
    );
    return new Graph(nodes, connections, height);
  }
}

/** Backwards-compatible convenience entry point for plugin callers. */
export function parseGr(source: string): Graph {
  return new GrParser().parse(source);
}
