import type { Link, PositionedNode } from "./types";

const R = 9;

export function startSimulation(
  container: HTMLElement,
  nodes: PositionedNode[],
  links: Link[],
  width: number,
  height: number,
): () => void {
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
        x2 -= (dx / distance) * (R + 3);
        y2 -= (dy / distance) * (R + 3);
      }
      link.el.setAttribute("x1", String(link.s.x));
      link.el.setAttribute("y1", String(link.s.y));
      link.el.setAttribute("x2", String(x2));
      link.el.setAttribute("y2", String(y2));
      if (link.weightLabel) {
        link.weightLabel.setAttribute("x", String((link.s.x + link.t.x) / 2));
        link.weightLabel.setAttribute("y", String((link.s.y + link.t.y) / 2));
      }
    });
    nodes.forEach((node) =>
      node.g.setAttribute("transform", `translate(${node.x},${node.y})`),
    );
  };
  const tick = () => {
    for (let i = 0; i < nodes.length; i++) {
      for (let j = i + 1; j < nodes.length; j++) {
        const a = nodes[i],
          b = nodes[j];
        let dx = b.x - a.x,
          dy = b.y - a.y;
        let distanceSquared = dx * dx + dy * dy;
        if (distanceSquared < 1) {
          dx = Math.random() - 0.5;
          dy = Math.random() - 0.5;
          distanceSquared = 1;
        }
        const force = (2500 / distanceSquared) * alpha;
        const distance = Math.sqrt(distanceSquared);
        const fx = (dx / distance) * force,
          fy = (dy / distance) * force;
        a.vx -= fx;
        a.vy -= fy;
        b.vx += fx;
        b.vy += fy;
      }
    }
    links.forEach((link) => {
      const dx = link.t.x - link.s.x,
        dy = link.t.y - link.s.y;
      const distance = Math.max(Math.sqrt(dx * dx + dy * dy), 1);
      const force = (distance - 90) * 0.04 * alpha;
      const fx = (dx / distance) * force,
        fy = (dy / distance) * force;
      link.s.vx += fx;
      link.s.vy += fy;
      link.t.vx -= fx;
      link.t.vy -= fy;
    });
    nodes.forEach((node) => {
      node.vx += (width / 2 - node.x) * 0.005 * alpha;
      node.vy += (height / 2 - node.y) * 0.005 * alpha;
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
      if (alpha > 0.005 || nodes.some((node) => node.fixed))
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
