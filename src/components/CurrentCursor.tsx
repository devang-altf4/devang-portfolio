"use client";

import { useEffect, useRef } from "react";

const dots = Array.from({ length: 7 }, (_, index) => index);

export default function CurrentCursor() {
  const cursor = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const root = cursor.current;
    if (!root || !window.matchMedia("(hover: hover) and (pointer: fine) and (prefers-reduced-motion: no-preference)").matches) return;

    document.body.classList.add("has-current-cursor");
    const elements = Array.from(root.querySelectorAll("i"));
    const points = dots.map(() => ({ x: 0, y: 0 }));
    let active = false;
    let frame = 0;
    let x = 0;
    let y = 0;

    const paint = () => {
      frame = 0;
      let moving = false;
      let nextX = x;
      let nextY = y;
      points.forEach((point, index) => {
        const softness = index === 0 ? 1 : 0.56;
        point.x += (nextX - point.x) * softness;
        point.y += (nextY - point.y) * softness;
        if (Math.abs(point.x - x) + Math.abs(point.y - y) > 0.4) moving = true;
        elements[index].style.transform = `translate3d(${point.x}px, ${point.y}px, 0) translate(-50%, -50%) scale(${1 - index * 0.11})`;
        nextX = point.x;
        nextY = point.y;
      });
      if (active && moving) frame = requestAnimationFrame(paint);
    };

    const hide = () => {
      active = false;
      root.classList.remove("is-active");
    };

    const move = (event: PointerEvent) => {
      if (event.pointerType === "touch" || !(event.target instanceof Element) || !event.target.closest("[data-current-cursor]")) {
        hide();
        return;
      }
      x = event.clientX;
      y = event.clientY;
      if (!active) {
        points.forEach((point) => Object.assign(point, { x, y }));
        active = true;
        root.classList.add("is-active");
      }
      if (!frame) frame = requestAnimationFrame(paint);
    };

    const scroll = () => {
      if (active && !document.elementFromPoint(x, y)?.closest("[data-current-cursor]")) hide();
    };

    window.addEventListener("pointermove", move, { passive: true });
    window.addEventListener("scroll", scroll, { passive: true });
    window.addEventListener("blur", hide);
    document.documentElement.addEventListener("pointerleave", hide);
    return () => {
      cancelAnimationFrame(frame);
      document.body.classList.remove("has-current-cursor");
      window.removeEventListener("pointermove", move);
      window.removeEventListener("scroll", scroll);
      window.removeEventListener("blur", hide);
      document.documentElement.removeEventListener("pointerleave", hide);
    };
  }, []);

  return <div ref={cursor} className="current-cursor" aria-hidden="true">{dots.map((dot) => <i key={dot} />)}</div>;
}
