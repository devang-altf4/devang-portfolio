"use client";

import { useEffect, useRef, useState, type ReactNode } from "react";

type Node = { y: number; x: number; tag: boolean };
type Line = { path: string; start: number; end: number; branch: boolean };
type Graph = { nodes: Node[]; lines: Line[]; height: number };

export default function CareerGraph({ children }: { children: ReactNode }) {
  const root = useRef<HTMLDivElement>(null);
  const svg = useRef<SVGSVGElement>(null);
  const [graph, setGraph] = useState<Graph | null>(null);

  useEffect(() => {
    const element = root.current;
    const diagram = svg.current;
    if (!element || !diagram) return;
    const rows = Array.from(element.querySelectorAll<HTMLElement>(".commit"));
    if (!rows.length) return;
    const observer = new ResizeObserver(() => {
      const height = element.offsetHeight;
      const spacing = diagram.clientWidth;
      const top = element.getBoundingClientRect().top;
      const main = 9;
      const branch = spacing - 12;
      const nodes = rows.map((row) => ({
        y: Math.round(row.getBoundingClientRect().top - top + 27),
        x: row.dataset.branch ? branch : main,
        tag: Boolean(row.dataset.tag),
      }));
      const lines: Line[] = [{ path: `M${main} 0 V${height}`, start: 0, end: height, branch: false }];
      nodes.forEach(({ x, y }, index) => {
        if (x === main) return;
        const before = Math.round(((nodes[index - 1]?.y ?? 0) + y) / 2);
        const after = Math.round(((nodes[index + 1]?.y ?? height) + y) / 2);
        const rise = Math.min(23, (y - before) * 0.76);
        const fall = Math.min(23, (after - y) * 0.76);
        lines.push({
          branch: true, start: before, end: after,
          path: `M${main} ${before} C${main} ${before + rise * 0.7} ${x} ${before + rise * 0.3} ${x} ${before + rise} V${after - fall} C${x} ${after - fall * 0.3} ${main} ${after - fall * 0.7} ${main} ${after}`,
        });
      });
      setGraph({ nodes, lines, height });
    });
    observer.observe(element);
    observer.observe(diagram);
    rows.forEach((row) => observer.observe(row));
    return () => observer.disconnect();
  }, []);

  useEffect(() => {
    const element = root.current;
    const diagram = svg.current;
    if (!element || !diagram || !graph) return;
    const draw = Array.from(diagram.querySelectorAll<SVGPathElement>(".graph-current"));
    const nodes = Array.from(diagram.querySelectorAll<SVGGElement>(".graph-node"));
    const pulses = Array.from(diagram.querySelectorAll<SVGPathElement>(".graph-pulse"));
    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)");
    let frame = 0;

    const render = () => {
      frame = 0;
      const bounds = element.getBoundingClientRect();
      const distance = Math.max(0, window.innerHeight * 0.74 - bounds.top);
      diagram.classList.toggle("is-visible", bounds.top < innerHeight && bounds.bottom > 0);
      graph.lines.forEach(({ start, end, branch }, index) => {
        const progress = reduced.matches ? 1 : Math.max(0, Math.min(1, (distance - start) / (end - start)));
        draw[index].style.strokeDashoffset = String(1 - progress);
        if (branch) pulses[index - 1].classList.toggle("is-lit", progress >= 0.99 && !reduced.matches);
      });
      graph.nodes.forEach(({ y }, index) => nodes[index].classList.toggle("is-lit", reduced.matches || distance >= y));
    };
    const schedule = () => { if (!frame) frame = requestAnimationFrame(render); };
    render();
    window.addEventListener("scroll", schedule, { passive: true });
    window.addEventListener("resize", schedule);
    reduced.addEventListener("change", schedule);
    return () => {
      cancelAnimationFrame(frame);
      window.removeEventListener("scroll", schedule);
      window.removeEventListener("resize", schedule);
      reduced.removeEventListener("change", schedule);
    };
  }, [graph]);

  return (
    <div ref={root} className="career-graph" data-measured={graph ? "true" : undefined}>
      <svg ref={svg} className="graph-diagram" height={graph?.height || 0} aria-hidden="true">
        {graph?.lines.map(({ path, branch }, index) => (
          <g key={index} className={branch ? "graph-branch" : undefined}>
            <path className="graph-base" d={path} />
            <path className="graph-current" d={path} pathLength="1" />
            {branch && <path className="graph-pulse" d={path} pathLength="1" />}
          </g>
        ))}
        {graph?.nodes.map(({ x, y, tag }, index) => (
          <g className={`graph-node${tag ? " graph-tag" : ""}`} transform={`translate(${x} ${y})`} key={index}>
            <circle className="graph-halo" r="8.2" />
            <circle className="graph-core" r={index === 0 ? 4.6 : 3.5} />
          </g>
        ))}
      </svg>
      {children}
    </div>
  );
}
