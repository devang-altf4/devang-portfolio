"use client";

import { useEffect, useRef } from "react";
import { drawResume, loadSheetFonts, sheetFonts } from "@/content/resume-sheet";
import { drawCreases } from "@/world/creases";

/** Asked for as soon as this file runs, not after the first paint: the forest is by far the biggest part of the code. */
const forest = () => import("@/walk/start");
if (typeof document !== "undefined" && document.documentElement.dataset.mode === "walk") forest().catch(() => {});
/** When nothing at all has moved for this long, the visitor gets the ordinary page. Nobody is left looking at a sheet of paper. */
const PATIENCE = 12000;

/**
 * The forest and the mist in front of it. While the forest loads, the fold lines of the crane draw themselves on
 * Devang's résumé; then the same sheet, now in 3D, folds itself along them. The forest itself is a separate download.
 */
export default function Walk() {
  const world = useRef<HTMLCanvasElement>(null), mist = useRef<HTMLDivElement>(null), ink = useRef<HTMLCanvasElement>(null), out = useRef<HTMLButtonElement>(null);
  useEffect(() => {
    const root = document.documentElement; if (root.dataset.mode !== "walk") return;
    let dead = false, raf = 0, stop = () => {}, goal = 0.04, shown = 0, ready = () => {}, seen = 0, moved = performance.now();
    root.dataset.awake = ""; // the script in the head (layout.tsx) stops waiting for the code
    const drawn = new Promise<void>((r) => { ready = r; });
    const leave = () => { dead = true; clearInterval(watch); cancelAnimationFrame(raf); stop(); root.dataset.mode = "still"; delete root.dataset.ready; };
    const watch = setInterval(() => {
      if (goal + shown > seen || document.hidden) { seen = goal + shown; moved = performance.now(); }
      else if (performance.now() - moved > PATIENCE) { console.warn("The forest did not arrive, showing the pages instead."); leave(); }
    }, 500);
    const late = setTimeout(() => out.current?.classList.add("show"), 9000);

    void (async () => {
      const c = ink.current!, size = Math.round(c.clientWidth * Math.min(2, devicePixelRatio || 1)), g = c.getContext("2d")!; c.width = c.height = size;
      await Promise.race([loadSheetFonts(), new Promise((r) => setTimeout(r, 3000))]); if (dead) return;
      const print = document.createElement("canvas"); print.width = print.height = size; drawResume(print.getContext("2d")!, size, sheetFonts());
      let last = performance.now(), age = 0;
      const tick = (now: number) => {
        const dt = Math.min(0.05, (now - last) / 1000); last = now; age += dt; shown = Math.min(goal, shown + dt * 0.78);
        g.clearRect(0, 0, size, size); g.globalAlpha = Math.min(1, age / 0.5); g.drawImage(print, 0, 0); g.globalAlpha = 1;
        drawCreases(g, size, shown, "rgba(98, 78, 108, 0.5)", Math.max(1, size / 620));
        if (shown >= 1) ready(); else if (!dead) raf = requestAnimationFrame(tick);
      };
      raf = requestAnimationFrame(tick);
      const { startWalk } = await forest(); if (dead) return; goal = 0.12;
      stop = await startWalk({ canvas: world.current!, mist: mist.current!, progress: (p) => { goal = Math.max(goal, 0.12 + p * 0.88); }, drawn, leave, gone: () => dead });
      if (dead) stop(); clearTimeout(late); clearInterval(watch);
    })().catch((e) => { console.warn("The forest could not be opened, showing the pages instead.", e); if (!dead) leave(); });

    const button = out.current; button?.addEventListener("click", leave);
    return () => { dead = true; clearTimeout(late); clearInterval(watch); cancelAnimationFrame(raf); button?.removeEventListener("click", leave); stop(); };
  }, []);
  return (
    <>
      <canvas ref={world} className="world" aria-hidden="true" />
      <div ref={mist} className="mist" role="status" aria-label="Loading">
        <div className="mist-sheet"><canvas ref={ink} aria-hidden="true" /></div>
        <button ref={out} type="button" className="mist-out">Skip to the simple version</button>
      </div>
    </>
  );
}
