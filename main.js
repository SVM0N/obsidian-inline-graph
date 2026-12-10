"use strict";
var __defProp = Object.defineProperty;
var __getOwnPropDesc = Object.getOwnPropertyDescriptor;
var __getOwnPropNames = Object.getOwnPropertyNames;
var __hasOwnProp = Object.prototype.hasOwnProperty;
var __export = (target, all) => {
  for (var name in all)
    __defProp(target, name, { get: all[name], enumerable: true });
};
var __copyProps = (to, from, except, desc) => {
  if (from && typeof from === "object" || typeof from === "function") {
    for (let key of __getOwnPropNames(from))
      if (!__hasOwnProp.call(to, key) && key !== except)
        __defProp(to, key, { get: () => from[key], enumerable: !(desc = __getOwnPropDesc(from, key)) || desc.enumerable });
  }
  return to;
};
var __toCommonJS = (mod) => __copyProps(__defProp({}, "__esModule", { value: true }), mod);

// src/main.ts
var main_exports = {};
__export(main_exports, {
  default: () => main_default
});
module.exports = __toCommonJS(main_exports);
var import_obsidian = require("obsidian");

// src/graph/connection.ts
var Connection = class {
  constructor(source, edge, target) {
    this._source = source;
    this._edge = edge;
    this._target = target;
  }
  get source() {
    return this._source;
  }
  get edge() {
    return this._edge;
  }
  get target() {
    return this._target;
  }
};

// src/graph/edge.ts
var Edge = class {
  constructor(directed = false, metadata = {}) {
    this._directed = directed;
    this._metadata = metadata;
  }
  get directed() {
    return this._directed;
  }
  get metadata() {
    return this._metadata;
  }
};

// src/graph/graph.ts
var Graph = class {
  constructor(nodes, connections, height = null) {
    this._nodes = nodes;
    this._connections = connections;
    this._height = height;
  }
  get nodes() {
    return this._nodes;
  }
  get connections() {
    return this._connections;
  }
  get height() {
    return this._height;
  }
};

// src/graph/node.ts
var Node = class {
  constructor(id, name = id, color = "", text = "", metadata = {}) {
    this._id = id;
    this._name = name;
    this._color = color;
    this._text = text;
    this._metadata = metadata;
  }
  get id() {
    return this._id;
  }
  get name() {
    return this._name;
  }
  get color() {
    return this._color;
  }
  get text() {
    return this._text;
  }
  get metadata() {
    return this._metadata;
  }
};

// src/graph/parser.ts
function serializeGraph(graph) {
  return {
    nodes: graph.nodes.map((node) => ({
      id: node.id,
      name: node.name,
      color: node.color,
      text: node.text,
      metadata: { ...node.metadata }
    })),
    connections: graph.connections.map(({ source, edge, target }) => ({
      sourceId: source.id,
      edge: { directed: edge.directed, metadata: { ...edge.metadata } },
      targetId: target.id
    })),
    height: graph.height
  };
}
function deserializeGraph(data) {
  const nodes = data.nodes.map(
    (node) => new Node(node.id, node.name, node.color, node.text, { ...node.metadata })
  );
  const byId = new Map(nodes.map((node) => [node.id, node]));
  const connections = data.connections.map(({ sourceId, edge, targetId }) => {
    const source = byId.get(sourceId);
    const target = byId.get(targetId);
    if (!source || !target)
      throw new Error("connection references an unknown node");
    return new Connection(
      source,
      new Edge(edge.directed, { ...edge.metadata }),
      target
    );
  });
  return new Graph(nodes, connections, data.height);
}
var GrParser = class {
  parse(source) {
    let height = null;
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
    const rawConnections = [];
    const ids = /* @__PURE__ */ new Set();
    const edgeRe = /([A-Za-z0-9_]+)\s*(->|-)\s*([A-Za-z0-9_]+)/g;
    let m;
    while (m = edgeRe.exec(edgePart)) {
      rawConnections.push({
        sourceId: m[1],
        directed: m[2] === "->",
        targetId: m[3]
      });
      ids.add(m[1]);
      ids.add(m[3]);
    }
    const meta = {};
    const metaRe = /([A-Za-z0-9_]+)\s*:\s*\{([^}]*)\}/g;
    while (m = metaRe.exec(metaPart)) {
      const props = {};
      const propRe = /([A-Za-z0-9_]+)\s*=\s*"([^"]*)"/g;
      let p;
      while (p = propRe.exec(m[2])) props[p[1]] = p[2];
      meta[m[1]] = props;
      ids.add(m[1]);
    }
    if (ids.size === 0) throw new Error("no nodes found");
    const nodes = [...ids].map(
      (id) => new Node(
        id,
        meta[id]?.name || id,
        meta[id]?.color || "",
        meta[id]?.text || "",
        { ...meta[id] || {} }
      )
    );
    const byId = new Map(nodes.map((node) => [node.id, node]));
    const connections = rawConnections.map(
      ({ sourceId, directed, targetId }) => new Connection(
        byId.get(sourceId),
        new Edge(directed),
        byId.get(targetId)
      )
    );
    return new Graph(nodes, connections, height);
  }
};
function parseGr(source) {
  return new GrParser().parse(source);
}

// src/graph/renderer/interactions.ts
function attachInteractions(node, svg, tooltip, width, reheat) {
  node.g.addEventListener("pointerenter", () => {
    node.c.setAttribute("r", "13.5");
    if (node.text) {
      tooltip.textContent = node.text;
      tooltip.classList.add("is-visible");
      tooltip.style.left = Math.min(node.x + 14, width - 270) + "px";
      tooltip.style.top = node.y + 14 + "px";
    }
  });
  node.g.addEventListener("pointerleave", () => {
    node.c.setAttribute("r", "9");
    tooltip.classList.remove("is-visible");
  });
  node.g.addEventListener("pointerdown", (event) => {
    event.preventDefault();
    node.g.setPointerCapture(event.pointerId);
    node.g.classList.add("is-dragging");
    node.fixed = true;
    const rect = svg.getBoundingClientRect();
    const move = (pointer) => {
      node.x = pointer.clientX - rect.left;
      node.y = pointer.clientY - rect.top;
      reheat();
    };
    const up = (pointer) => {
      node.g.releasePointerCapture(pointer.pointerId);
      node.g.classList.remove("is-dragging");
      node.fixed = false;
      node.g.removeEventListener("pointermove", move);
      node.g.removeEventListener("pointerup", up);
    };
    node.g.addEventListener("pointermove", move);
    node.g.addEventListener("pointerup", up);
  });
}

// src/graph/renderer/simulation.ts
var R = 9;
function startSimulation(container, nodes, links, width, height) {
  let alpha = 1;
  let running = false;
  const draw = () => {
    links.forEach((link) => {
      let x2 = link.t.x;
      let y2 = link.t.y;
      if (link.connection.edge.directed) {
        const dx = link.t.x - link.s.x;
        const dy = link.t.y - link.s.y;
        const distance = Math.max(Math.hypot(dx, dy), 1);
        x2 -= dx / distance * (R + 3);
        y2 -= dy / distance * (R + 3);
      }
      link.el.setAttribute("x1", String(link.s.x));
      link.el.setAttribute("y1", String(link.s.y));
      link.el.setAttribute("x2", String(x2));
      link.el.setAttribute("y2", String(y2));
    });
    nodes.forEach(
      (node) => node.g.setAttribute("transform", `translate(${node.x},${node.y})`)
    );
  };
  const tick = () => {
    for (let i = 0; i < nodes.length; i++) {
      for (let j = i + 1; j < nodes.length; j++) {
        const a = nodes[i], b = nodes[j];
        let dx = b.x - a.x, dy = b.y - a.y;
        let distanceSquared = dx * dx + dy * dy;
        if (distanceSquared < 1) {
          dx = Math.random() - 0.5;
          dy = Math.random() - 0.5;
          distanceSquared = 1;
        }
        const force = 2500 / distanceSquared * alpha;
        const distance = Math.sqrt(distanceSquared);
        const fx = dx / distance * force, fy = dy / distance * force;
        a.vx -= fx;
        a.vy -= fy;
        b.vx += fx;
        b.vy += fy;
      }
    }
    links.forEach((link) => {
      const dx = link.t.x - link.s.x, dy = link.t.y - link.s.y;
      const distance = Math.max(Math.sqrt(dx * dx + dy * dy), 1);
      const force = (distance - 90) * 0.04 * alpha;
      const fx = dx / distance * force, fy = dy / distance * force;
      link.s.vx += fx;
      link.s.vy += fy;
      link.t.vx -= fx;
      link.t.vy -= fy;
    });
    nodes.forEach((node) => {
      node.vx += (width / 2 - node.x) * 5e-3 * alpha;
      node.vy += (height / 2 - node.y) * 5e-3 * alpha;
      if (!node.fixed) {
        node.vx *= 0.85;
        node.vy *= 0.85;
        node.x += node.vx;
        node.y += node.vy;
      } else {
        node.vx = 0;
        node.vy = 0;
      }
      node.x = Math.min(Math.max(node.x, R + 2), width - R - 2);
      node.y = Math.min(Math.max(node.y, R + 2), height - R - 22);
    });
    draw();
    alpha *= 0.97;
  };
  const start = () => {
    if (running) return;
    running = true;
    const loop = () => {
      if (!container.isConnected) {
        running = false;
        return;
      }
      tick();
      if (alpha > 5e-3 || nodes.some((node) => node.fixed))
        window.requestAnimationFrame(loop);
      else running = false;
    };
    window.requestAnimationFrame(loop);
  };
  start();
  return () => {
    alpha = Math.max(alpha, 0.3);
    start();
  };
}

// src/graph/renderer/svg.ts
var NS = "http://www.w3.org/2000/svg";
function svgEl(tag, attrs) {
  const element = document.createElementNS(NS, tag);
  for (const key in attrs) element.setAttribute(key, String(attrs[key]));
  return element;
}
function addArrowMarker(svg) {
  const markerId = "gr-arrow-" + Math.random().toString(36).slice(2, 8);
  const defs = svgEl("defs", {});
  const marker = svgEl("marker", {
    id: markerId,
    viewBox: "0 0 10 10",
    refX: 9,
    refY: 5,
    markerWidth: 7,
    markerHeight: 7,
    orient: "auto"
  });
  marker.appendChild(
    svgEl("path", {
      d: "M0,0 L10,5 L0,10 z",
      fill: "var(--background-modifier-border)"
    })
  );
  defs.appendChild(marker);
  svg.appendChild(defs);
  return markerId;
}

// src/graph/renderer/types.ts
function positionNodes(nodes, width, height) {
  return nodes.map((node, i) => {
    const angle = 2 * Math.PI * i / nodes.length;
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
      c: document.createElementNS("http://www.w3.org/2000/svg", "circle")
    };
  });
}

// src/graph/renderer.ts
var R2 = 9;
var HEIGHT = 320;
function render(container, graph) {
  container.empty();
  container.classList.add("inline-graph-container");
  const width = Math.max(container.clientWidth, 300);
  const height = graph.height || HEIGHT;
  const svg = svgEl("svg", { width: "100%", height });
  svg.classList.add("inline-graph-svg");
  container.appendChild(svg);
  const markerId = addArrowMarker(svg);
  const tooltip = container.createDiv();
  tooltip.classList.add("inline-graph-tooltip");
  const nodes = positionNodes(graph.nodes, width, height);
  const nodeByModel = new Map(
    graph.nodes.map((node, index) => [node, nodes[index]])
  );
  const links = graph.connections.map((connection) => ({
    s: nodeByModel.get(connection.source),
    t: nodeByModel.get(connection.target),
    connection,
    el: svgEl("line", {})
  }));
  links.forEach((link) => {
    const line = svgEl("line", {
      stroke: "var(--background-modifier-border)",
      "stroke-width": 1.5
    });
    if (link.connection.edge.directed)
      line.setAttribute("marker-end", `url(#${markerId})`);
    svg.appendChild(line);
    link.el = line;
  });
  const accent = "var(--interactive-accent)";
  nodes.forEach((node) => {
    const group = svgEl("g", {});
    group.classList.add("inline-graph-node");
    const circle = svgEl("circle", { r: R2, fill: node.color || accent });
    const label = svgEl("text", {
      y: R2 + 14,
      "text-anchor": "middle",
      "font-size": "11px",
      fill: "var(--text-muted)"
    });
    label.textContent = node.name;
    group.appendChild(circle);
    group.appendChild(label);
    svg.appendChild(group);
    node.g = group;
    node.c = circle;
  });
  const reheat = startSimulation(container, nodes, links, width, height);
  nodes.forEach(
    (node) => attachInteractions(node, svg, tooltip, width, reheat)
  );
}

// src/main.ts
var InlineGraphPlugin = class extends import_obsidian.Plugin {
  static {
    this.parseGr = parseGr;
  }
  static {
    this.GrParser = GrParser;
  }
  static {
    this.serializeGraph = serializeGraph;
  }
  static {
    this.deserializeGraph = deserializeGraph;
  }
  onload() {
    this.registerMarkdownCodeBlockProcessor("gr", (source, el) => {
      try {
        const graph = parseGr(source);
        window.requestAnimationFrame(() => render(el, graph));
      } catch (e) {
        const message = e instanceof Error ? e.message : String(e);
        el.createEl("pre", { text: "gr error: " + message });
      }
    });
  }
};
var main_default = InlineGraphPlugin;
