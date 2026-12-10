const NS = "http://www.w3.org/2000/svg";

export function svgEl<K extends keyof SVGElementTagNameMap>(
  tag: K,
  attrs: Record<string, string | number>,
): SVGElementTagNameMap[K] {
  const element = document.createElementNS(NS, tag);
  for (const key in attrs) element.setAttribute(key, String(attrs[key]));
  return element;
}

export function addArrowMarker(svg: SVGSVGElement): string {
  const markerId = "gr-arrow-" + Math.random().toString(36).slice(2, 8);
  const defs = svgEl("defs", {});
  const marker = svgEl("marker", {
    id: markerId,
    viewBox: "0 0 10 10",
    refX: 9,
    refY: 5,
    markerWidth: 7,
    markerHeight: 7,
    orient: "auto",
  });
  marker.appendChild(
    svgEl("path", {
      d: "M0,0 L10,5 L0,10 z",
      fill: "var(--background-modifier-border)",
    }),
  );
  defs.appendChild(marker);
  svg.appendChild(defs);
  return markerId;
}
