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
    edge: {
      directed: boolean;
      weight?: number | null;
      metadata: Record<string, string>;
    };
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
      edge: {
        directed: edge.directed,
        weight: edge.weight,
        metadata: { ...edge.metadata },
      },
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

interface ParsedEdge {
  sourceId: string;
  directed: boolean;
  targetId: string;
  weight: number | null;
}

interface GraphSections {
  edges: string;
  metadata: string;
}

function parseHeightDirective(source: string): {
  height: number | null;
  body: string;
} {
  const nl = source.indexOf("\n");
  const firstLine = nl === -1 ? source : source.slice(0, nl);
  const match = firstLine.match(/^\s*height\s*=\s*(\d+)\s*$/);
  if (!match) return { height: null, body: source };
  return {
    height: parseInt(match[1], 10),
    body: nl === -1 ? "" : source.slice(nl + 1),
  };
}

function splitSections(source: string): GraphSections {
  const open = source.indexOf("[");
  if (open === -1) return { edges: source.replace(/:\s*$/m, ""), metadata: "" };
  const close = source.lastIndexOf("]");
  return {
    edges: source.slice(0, open).replace(/:\s*$/m, ""),
    metadata: source.slice(open + 1, close !== -1 ? close : source.length),
  };
}

function parseEdges(source: string, ids: Set<string>): ParsedEdge[] {
  const connections: ParsedEdge[] = [];
  const edgeRe =
    /([A-Za-z0-9_]+)\s*(->|-)\s*([A-Za-z0-9_]+)(?:\s*\(\s*([+-]?(?:\d+(?:\.\d*)?|\.\d+))\s*\))?/g;
  let match: RegExpExecArray | null;
  while ((match = edgeRe.exec(source))) {
    connections.push({
      sourceId: match[1],
      directed: match[2] === "->",
      targetId: match[3],
      weight: match[4] === undefined ? null : Number(match[4]),
    });
    ids.add(match[1]);
    ids.add(match[3]);
  }
  return connections;
}

function parseMetadata(
  source: string,
  ids: Set<string>,
): Record<string, Record<string, string>> {
  const metadata: Record<string, Record<string, string>> = {};
  const metaRe = /([A-Za-z0-9_]+)\s*:\s*\{([^}]*)\}/g;
  let match: RegExpExecArray | null;
  while ((match = metaRe.exec(source))) {
    const props: Record<string, string> = {};
    const propRe = /([A-Za-z0-9_]+)\s*=\s*"([^"]*)"/g;
    let prop: RegExpExecArray | null;
    while ((prop = propRe.exec(match[2]))) props[prop[1]] = prop[2];
    metadata[match[1]] = props;
    ids.add(match[1]);
  }
  return metadata;
}

/** Parses one `gr` code block into a graph. Instances keep parsing state local to a call. */
export class GrParser {
  parse(source: string): Graph {
    const { height, body } = parseHeightDirective(source);
    const { edges, metadata: metadataSection } = splitSections(body);
    const ids = new Set<string>();
    const rawConnections = parseEdges(edges, ids);
    const meta = parseMetadata(metadataSection, ids);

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
