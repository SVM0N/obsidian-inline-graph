"use strict";

export interface GraphNode {
  id: string;
  name: string;
  color: string;
  text: string;
}

export interface GraphEdge {
  source: string;
  target: string;
  directed: boolean;
}

export function parseGr(source: string): { nodes: GraphNode[]; edges: GraphEdge[]; height: number | null } {
  // optional first-line directive: height=480
  let height: number | null = null;
  const nl = source.indexOf('\n');
  const firstLine = nl === -1 ? source : source.slice(0, nl);
  const hm = firstLine.match(/^\s*height\s*=\s*(\d+)\s*$/);
  if (hm) {
    height = parseInt(hm[1], 10);
    source = nl === -1 ? '' : source.slice(nl + 1);
  }

  let edgePart = source;
  let metaPart = '';

  const open = source.indexOf('[');
  if (open !== -1) {
    edgePart = source.slice(0, open);
    const close = source.lastIndexOf(']');
    metaPart = source.slice(open + 1, close !== -1 ? close : source.length);
  }
  edgePart = edgePart.replace(/:\s*$/m, '');

  const edges: GraphEdge[] = [];
  const ids = new Set<string>();
  // `a-b` is undirected, `a->b` is directed
  const edgeRe = /([A-Za-z0-9_]+)\s*(->|-)\s*([A-Za-z0-9_]+)/g;
  let m: RegExpExecArray | null;
  while ((m = edgeRe.exec(edgePart))) {
    edges.push({ source: m[1], target: m[3], directed: m[2] === '->' });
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

  if (ids.size === 0) throw new Error('no nodes found');

  const nodes = [...ids].map((id) => ({
    id,
    name: (meta[id] && meta[id].name) || id,
    color: (meta[id] && meta[id].color) || '',
    text: (meta[id] && meta[id].text) || '',
  }));

  return { nodes, edges, height };
}

