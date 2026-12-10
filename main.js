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

// src/graph/parser.ts
function parseGr(source) {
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
    rawConnections.push({ sourceId: m[1], directed: m[2] === "->", targetId: m[3] });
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
  const nodes = [...ids].map((id) => ({
    id,
    name: meta[id]?.name || id,
    color: meta[id]?.color || "",
    text: meta[id]?.text || "",
    metadata: { ...meta[id] || {} }
  }));
  const byId = new Map(nodes.map((node) => [node.id, node]));
  const connections = rawConnections.map(({ sourceId, directed, targetId }) => ({
    source: byId.get(sourceId),
    edge: { directed, metadata: {} },
    target: byId.get(targetId)
  }));
  return { nodes, connections, height };
}

// src/graph/renderer.ts
var NS = "http://www.w3.org/2000/svg";
var R = 9;
var HEIGHT = 320;
function svgEl(tag, attrs) {
  const e = document.createElementNS(NS, tag);
  for (const k in attrs) e.setAttribute(k, String(attrs[k]));
  return e;
}
function render(container, graph) {
  container.empty();
  container.classList.add("inline-graph-container");
  const width = Math.max(container.clientWidth, 300);
  const height = graph.height || HEIGHT;
  const svg = svgEl("svg", { width: "100%", height });
  svg.classList.add("inline-graph-svg");
  container.appendChild(svg);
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
    svgEl("path", { d: "M0,0 L10,5 L0,10 z", fill: "var(--background-modifier-border)" })
  );
  defs.appendChild(marker);
  svg.appendChild(defs);
  const tip = container.createDiv();
  tip.classList.add("inline-graph-tooltip");
  const graphNodes = graph.nodes.map((node) => ({
    ...node,
    x: 0,
    y: 0,
    vx: 0,
    vy: 0,
    fixed: false,
    g: svgEl("g", {}),
    c: svgEl("circle", {})
  }));
  graphNodes.forEach((n, i) => {
    const a = 2 * Math.PI * i / graphNodes.length;
    n.x = width / 2 + Math.cos(a) * Math.min(width, height) * 0.25;
    n.y = height / 2 + Math.sin(a) * Math.min(width, height) * 0.25;
    n.vx = 0;
    n.vy = 0;
    n.fixed = false;
  });
  const positionedByNode = new Map(graph.nodes.map((node, index) => [node, graphNodes[index]]));
  const links = graph.connections.map((connection) => ({
    s: positionedByNode.get(connection.source),
    t: positionedByNode.get(connection.target),
    connection,
    el: svgEl("line", {})
  }));
  links.forEach((l) => {
    const line = svgEl("line", {
      stroke: "var(--background-modifier-border)",
      "stroke-width": 1.5
    });
    if (l.connection.edge.directed) line.setAttribute("marker-end", `url(#${markerId})`);
    svg.appendChild(line);
    l.el = line;
  });
  const accent = "var(--interactive-accent)";
  graphNodes.forEach((n) => {
    const g = svgEl("g", {});
    g.classList.add("inline-graph-node");
    const c = svgEl("circle", { r: R, fill: n.color || accent });
    const label = svgEl("text", {
      y: R + 14,
      "text-anchor": "middle",
      "font-size": "11px",
      fill: "var(--text-muted)"
    });
    label.textContent = n.name;
    g.appendChild(c);
    g.appendChild(label);
    svg.appendChild(g);
    n.g = g;
    n.c = c;
    g.addEventListener("pointerenter", () => {
      c.setAttribute("r", String(R * 1.5));
      if (n.text) {
        tip.textContent = n.text;
        tip.classList.add("is-visible");
        tip.style.left = Math.min(n.x + 14, width - 270) + "px";
        tip.style.top = n.y + 14 + "px";
      }
    });
    g.addEventListener("pointerleave", () => {
      c.setAttribute("r", String(R));
      tip.classList.remove("is-visible");
    });
    g.addEventListener("pointerdown", (ev) => {
      ev.preventDefault();
      g.setPointerCapture(ev.pointerId);
      g.classList.add("is-dragging");
      n.fixed = true;
      const rect = svg.getBoundingClientRect();
      const move = (e) => {
        n.x = e.clientX - rect.left;
        n.y = e.clientY - rect.top;
        alpha = Math.max(alpha, 0.3);
        if (!running) start();
      };
      const up = (e) => {
        g.releasePointerCapture(e.pointerId);
        g.classList.remove("is-dragging");
        n.fixed = false;
        g.removeEventListener("pointermove", move);
        g.removeEventListener("pointerup", up);
      };
      g.addEventListener("pointermove", move);
      g.addEventListener("pointerup", up);
    });
  });
  let alpha = 1;
  let running = false;
  function tick() {
    for (let i = 0; i < graphNodes.length; i++) {
      for (let j = i + 1; j < graphNodes.length; j++) {
        const a = graphNodes[i], b = graphNodes[j];
        let dx = b.x - a.x, dy = b.y - a.y;
        let d2 = dx * dx + dy * dy;
        if (d2 < 1) {
          dx = Math.random() - 0.5;
          dy = Math.random() - 0.5;
          d2 = 1;
        }
        const f = 2500 / d2 * alpha;
        const d = Math.sqrt(d2);
        const fx = dx / d * f, fy = dy / d * f;
        a.vx -= fx;
        a.vy -= fy;
        b.vx += fx;
        b.vy += fy;
      }
    }
    const rest = 90;
    links.forEach((l) => {
      const dx = l.t.x - l.s.x, dy = l.t.y - l.s.y;
      const d = Math.max(Math.sqrt(dx * dx + dy * dy), 1);
      const f = (d - rest) * 0.04 * alpha;
      const fx = dx / d * f, fy = dy / d * f;
      l.s.vx += fx;
      l.s.vy += fy;
      l.t.vx -= fx;
      l.t.vy -= fy;
    });
    graphNodes.forEach((n) => {
      n.vx += (width / 2 - n.x) * 5e-3 * alpha;
      n.vy += (height / 2 - n.y) * 5e-3 * alpha;
      if (!n.fixed) {
        n.vx *= 0.85;
        n.vy *= 0.85;
        n.x += n.vx;
        n.y += n.vy;
      } else {
        n.vx = 0;
        n.vy = 0;
      }
      n.x = Math.min(Math.max(n.x, R + 2), width - R - 2);
      n.y = Math.min(Math.max(n.y, R + 2), height - R - 22);
    });
    draw();
    alpha *= 0.97;
  }
  function draw() {
    links.forEach((l) => {
      let x2 = l.t.x;
      let y2 = l.t.y;
      if (l.connection.edge.directed) {
        const dx = l.t.x - l.s.x;
        const dy = l.t.y - l.s.y;
        const d = Math.max(Math.hypot(dx, dy), 1);
        x2 -= dx / d * (R + 3);
        y2 -= dy / d * (R + 3);
      }
      l.el.setAttribute("x1", String(l.s.x));
      l.el.setAttribute("y1", String(l.s.y));
      l.el.setAttribute("x2", String(x2));
      l.el.setAttribute("y2", String(y2));
    });
    graphNodes.forEach((n) => {
      n.g.setAttribute("transform", `translate(${n.x},${n.y})`);
    });
  }
  function start() {
    running = true;
    const loop = () => {
      if (!container.isConnected) {
        running = false;
        return;
      }
      tick();
      if (alpha > 5e-3 || graphNodes.some((n) => n.fixed)) {
        window.requestAnimationFrame(loop);
      } else {
        running = false;
      }
    };
    window.requestAnimationFrame(loop);
  }
  start();
}

// src/main.ts
var InlineGraphPlugin = class extends import_obsidian.Plugin {
  static {
    this.parseGr = parseGr;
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
