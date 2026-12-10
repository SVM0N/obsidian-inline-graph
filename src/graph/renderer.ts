import type { Graph } from "./parser";
import { attachInteractions } from "./renderer/interactions";
import { startSimulation } from "./renderer/simulation";
import { addArrowMarker, svgEl } from "./renderer/svg";
import { positionNodes, type Link } from "./renderer/types";

const R = 9;
const HEIGHT = 320;

export function render(
  container: HTMLElement & { empty(): void; createDiv(): HTMLDivElement },
  graph: Graph,
): void {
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
    graph.nodes.map((node, index) => [node, nodes[index]]),
  );
  const links: Link[] = graph.connections.map((connection) => ({
    s: nodeByModel.get(connection.source)!,
    t: nodeByModel.get(connection.target)!,
    connection,
    el: svgEl("line", {}),
  }));
  links.forEach((link) => {
    const line = svgEl("line", {
      stroke: "var(--background-modifier-border)",
      "stroke-width": 1.5,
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
    const circle = svgEl("circle", { r: R, fill: node.color || accent });
    const label = svgEl("text", {
      y: R + 14,
      "text-anchor": "middle",
      "font-size": "11px",
      fill: "var(--text-muted)",
    });
    label.textContent = node.name;
    group.appendChild(circle);
    group.appendChild(label);
    svg.appendChild(group);
    node.g = group;
    node.c = circle;
  });
  const reheat = startSimulation(container, nodes, links, width, height);
  nodes.forEach((node) =>
    attachInteractions(node, svg, tooltip, width, reheat),
  );
}
