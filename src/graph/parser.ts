"use strict";

export interface Node {
  id: string;
  name: string;
  color: string;
  text: string;
  metadata: Record<string, string>;
}

export interface Edge {
  directed: boolean;
  metadata: Record<string, string>;
}

export interface Connection {
  source: Node;
  edge: Edge;
  target: Node;
}

export interface Graph {
  nodes: Node[];
  connections: Connection[];
  height: number | null;
}

/** ID-based shape used for JSON persistence; references are reconstructed on load. */
export interface SerializedGraph {
  nodes: Node[];
  connections: Array<{ sourceId: string; edge: Edge; targetId: string }>;
  height: number | null;
}

export function serializeGraph(graph: Graph): SerializedGraph {
  return {
    nodes: graph.nodes.map((node) => ({ ...node, metadata: { ...node.metadata } })),
    connections: graph.connections.map(({ source, edge, target }) => ({
      sourceId: source.id,
      edge: { ...edge, metadata: { ...edge.metadata } },
      targetId: target.id,
    })),
    height: graph.height,
  };
}

export function deserializeGraph(data: SerializedGraph): Graph {
  const nodes = data.nodes.map((node) => ({ ...node, metadata: { ...node.metadata } }));
  const byId = new Map(nodes.map((node) => [node.id, node]));
  const connections = data.connections.map(({ sourceId, edge, targetId }) => {
    const source = byId.get(sourceId);
    const target = byId.get(targetId);
    if (!source || !target) throw new Error("connection references an unknown node");
    return { source, edge: { ...edge, metadata: { ...edge.metadata } }, target };
  });
  return { nodes, connections, height: data.height };
}

export function parseGr(source: string): Graph {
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

  const rawConnections: Array<{ sourceId: string; directed: boolean; targetId: string }> = [];
  const ids = new Set<string>();
  const edgeRe = /([A-Za-z0-9_]+)\s*(->|-)\s*([A-Za-z0-9_]+)/g;
  let m: RegExpExecArray | null;
  while ((m = edgeRe.exec(edgePart))) {
    rawConnections.push({ sourceId: m[1], directed: m[2] === "->", targetId: m[3] });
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
  const nodes = [...ids].map((id): Node => ({
    id,
    name: meta[id]?.name || id,
    color: meta[id]?.color || "",
    text: meta[id]?.text || "",
    metadata: { ...(meta[id] || {}) },
  }));
  const byId = new Map(nodes.map((node) => [node.id, node]));
  const connections = rawConnections.map(({ sourceId, directed, targetId }): Connection => ({
    source: byId.get(sourceId)!,
    edge: { directed, metadata: {} },
    target: byId.get(targetId)!,
  }));
  return { nodes, connections, height };
}
