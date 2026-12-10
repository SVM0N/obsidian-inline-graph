import type { Graph } from "./parser";
import { attachInteractions } from "./renderer/interactions";
import { startSimulation } from "./renderer/simulation";
import { addArrowMarker, svgEl } from "./renderer/svg";
import { positionNodes, type Link } from "./renderer/types";

const R = 9;
const HEIGHT = 320;
const ACCENT = "var(--interactive-accent)";
const EDGE_COLOR = "var(--background-modifier-border)";

type GraphContainer = HTMLElement & {
  empty(): void;
  createDiv(): HTMLDivElement;
};

interface RenderSurface {
  svg: SVGSVGElement;
  tooltip: HTMLDivElement;
  width: number;
  height: number;
  markerId: string;
}

export function render(container: GraphContainer, graph: Graph): void {
  const surface = createRenderSurface(container, graph);
  const nodes = positionNodes(graph.nodes, surface.width, surface.height);
  const links = createLinks(graph, nodes, surface.svg, surface.markerId);
  createNodeElements(nodes, surface.svg);
  const reheat = startSimulation(
    container,
    nodes,
    links,
    surface.width,
    surface.height,
  );
  attachNodeInteractions(nodes, surface, reheat);
}

function createRenderSurface(
  container: GraphContainer,
  graph: Graph,
): RenderSurface {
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
  return { svg, tooltip, width, height, markerId };
}

function createLinks(
  graph: Graph,
  nodes: ReturnType<typeof positionNodes>,
  svg: SVGSVGElement,
  markerId: string,
): Link[] {
  const nodeByModel = new Map(
    graph.nodes.map((node, index) => [node, nodes[index]]),
  );
  const links: Link[] = graph.connections.map((connection) => ({
    s: nodeByModel.get(connection.source)!,
    t: nodeByModel.get(connection.target)!,
    connection,
    el: svgEl("line", {}),
    weightLabel: null,
  }));
  links.forEach((link) => {
    const line = svgEl("line", {
      stroke: EDGE_COLOR,
      "stroke-width": 1.5,
    });
    if (link.connection.edge.directed)
      line.setAttribute("marker-end", `url(#${markerId})`);
    svg.appendChild(line);
    link.el = line;
    const weight = link.connection.edge.weight;
    if (weight !== null) {
      const label = svgEl("text", {
        "text-anchor": "middle",
        "dominant-baseline": "central",
        "font-size": "11px",
        fill: "var(--text-muted)",
        stroke: "var(--background-primary)",
        "stroke-width": "4px",
        "stroke-linejoin": "round",
        "paint-order": "stroke",
      });
      label.textContent = String(weight);
      svg.appendChild(label);
      link.weightLabel = label;
    }
  });
  return links;
}

function createNodeElements(
  nodes: ReturnType<typeof positionNodes>,
  svg: SVGSVGElement,
): void {
  nodes.forEach((node) => {
    const group = svgEl("g", {});
    group.classList.add("inline-graph-node");
    const circle = svgEl("circle", { r: R, fill: node.color || ACCENT });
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
}

function attachNodeInteractions(
  nodes: ReturnType<typeof positionNodes>,
  surface: RenderSurface,
  reheat: () => void,
): void {
  nodes.forEach((node) =>
    attachInteractions(
      node,
      surface.svg,
      surface.tooltip,
      surface.width,
      reheat,
    ),
  );
}
