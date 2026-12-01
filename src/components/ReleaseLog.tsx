"use client";

import { useEffect, useRef, type ReactNode } from "react";

const glyphs = "+-./0123456789#*ABCDEFGHIJKLMNOPQRSTUVWXYZ";

export default function ReleaseLog({ children }: { children: ReactNode }) {
  const log = useRef<HTMLDivElement>(null);
  const trace = useRef<HTMLSpanElement>(null);

  useEffect(() => {
    const root = log.current;
    const wire = trace.current;
    if (!root || !wire) return;
    const preference = window.matchMedia("(prefers-reduced-motion: reduce)");
    const animations = new Set<number>();
    const animate = (duration: number, update: (progress: number) => void, done: () => void) => {
      const started = performance.now();
      let id = 0;
      const step = (now: number) => {
        animations.delete(id);
        const progress = Math.min(1, (now - started) / duration);
        update(progress);
        if (progress >= 1) done();
        else {
          id = requestAnimationFrame(step);
          animations.add(id);
        }
      };
      id = requestAnimationFrame(step);
      animations.add(id);
    };

    const reveal = new IntersectionObserver((entries) => {
      for (const { target, isIntersecting } of entries) {
        if (!isIntersecting) continue;
        reveal.unobserve(target);
        const element = target as HTMLElement;
        if (preference.matches) {
          element.classList.add("is-fading");
          continue;
        }
        if (element.classList.contains("release-media")) {
          element.classList.add("is-compiling");
          continue;
        }
        if (element.classList.contains("release-title")) {
          const original = element.querySelector<HTMLElement>("[data-release-name]");
          const echo = element.querySelector<HTMLElement>("[data-release-scramble]");
          if (!original || !echo) continue;
          const name = original.textContent ?? "";
          let lastTick = -1;
          element.classList.add("is-scrambling");
          animate(610, (progress) => {
            const tick = Math.floor(progress * 17);
            if (tick === lastTick) return;
            lastTick = tick;
            const fixed = Math.floor(progress * name.length);
            echo.textContent = Array.from(name, (character, index) => {
              if (index < fixed || character === " ") return character;
              return glyphs[(index * 11 + tick * 13 + character.charCodeAt(0)) % glyphs.length];
            }).join("");
          }, () => element.classList.remove("is-scrambling"));
          continue;
        }

        const lines = Array.from(element.querySelectorAll<HTMLElement>(".changelog-line")).map((line) => ({
          text: line.querySelector("[data-change]")?.textContent ?? "",
          copy: line.querySelector<HTMLElement>("[data-typing]"),
        }));
        const length = lines.reduce((total, line) => total + line.text.length, 0);
        element.classList.add("is-typing");
        animate(Math.min(2400, 680 + length * 2), (progress) => {
          let count = Math.floor(length * progress);
          for (const { text, copy } of lines) {
            const visible = text.slice(0, Math.max(0, count));
            if (copy && copy.textContent !== visible) copy.textContent = visible;
            count -= text.length;
          }
        }, () => element.classList.remove("is-typing"));
      }
    }, { rootMargin: "0px 0px -24px" });

    root.querySelectorAll(".release-title, .release-media, .changelog").forEach((element) => reveal.observe(element));

    let frame = 0;
    const progress = () => {
      frame = 0;
      const bounds = root.getBoundingClientRect();
      const read = Math.max(0, innerHeight * 0.66 - bounds.top);
      const remaining = Math.max(0, document.documentElement.scrollHeight - scrollY - innerHeight);
      const ratio = Math.min(1, read / Math.max(1, Math.min(bounds.height, read + remaining)));
      wire.style.transform = `scaleY(${ratio})`;
    };
    const schedule = () => { if (!frame) frame = requestAnimationFrame(progress); };
    const size = new ResizeObserver(schedule);
    size.observe(root);
    progress();
    window.addEventListener("scroll", schedule, { passive: true });

    return () => {
      reveal.disconnect();
      size.disconnect();
      window.removeEventListener("scroll", schedule);
      cancelAnimationFrame(frame);
      animations.forEach(cancelAnimationFrame);
      root.querySelectorAll(".is-scrambling, .is-typing").forEach((element) => {
        element.classList.remove("is-scrambling", "is-typing");
      });
    };
  }, []);

  return (
    <div className="release-log" ref={log}>
      <div className="release-wire" aria-hidden="true"><span ref={trace} /></div>
      {children}
    </div>
  );
}
