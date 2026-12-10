import type { PositionedNode } from "./types";

export function attachInteractions(
  node: PositionedNode,
  svg: SVGSVGElement,
  tooltip: HTMLDivElement,
  width: number,
  reheat: () => void,
): void {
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
    const move = (pointer: PointerEvent) => {
      node.x = pointer.clientX - rect.left;
      node.y = pointer.clientY - rect.top;
      reheat();
    };
    const up = (pointer: PointerEvent) => {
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
