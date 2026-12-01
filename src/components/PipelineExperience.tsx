"use client";

import { useRouter } from "next/navigation";
import { useEffect, useRef, useState, type CSSProperties, type MouseEvent, type ReactNode } from "react";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { copy, modules, routes } from "@/content/site";
import { getLenis, scrollToHash } from "./SmoothScroll";
import { previews } from "./pipelinePreviews";
import type { createPipelineScene, PipelineMotion } from "./pipelineScene";

type Scene = NonNullable<ReturnType<typeof createPipelineScene>>;
type Position = (index: number, instant?: boolean) => void;

function returnIndex() {
  const [anchor, query] = location.hash.split("?");
  if (anchor !== "#pipeline") return -1;
  const slug = new URLSearchParams(query || location.search).get("m");
  return modules.findIndex((module) => module.slug === slug);
}

export default function PipelineExperience({ heading, children }: { heading: ReactNode; children: ReactNode }) {
  const router = useRouter();
  const stage = useRef<HTMLDivElement>(null);
  const canvas = useRef<HTMLCanvasElement>(null);
  const frame = useRef<HTMLDivElement>(null);
  const overlay = useRef<HTMLDivElement>(null);
  const scene = useRef<Scene | null>(null);
  const position = useRef<Position | null>(null);
  const navigation = useRef<number>(0);
  const motion = useRef<PipelineMotion>({ progress: 0, active: 0, opening: null, openingTime: 0 });
  const [mode, setMode] = useState<"pending" | "fallback" | "scene">("pending");
  const [active, setActive] = useState(0);

  useEffect(() => {
    const media = window.matchMedia("(prefers-reduced-motion: reduce)");
    let cancelled = false;
    let generation = 0;
    let idle = 0;
    let wait = 0;
    let stopWaiting = () => {};

    // Building the board costs a few hundred ms of main thread, and the
    // pipeline sits right under the hero. So it waits for whichever comes
    // first: the hero's power-on finishing (then idle time), or the reader
    // heading toward the pipeline. Either way the hero animates undisturbed.
    const whenNear = (target: Element, run: () => void) => {
      stopWaiting();
      let started = false;
      const start = () => {
        if (started) return;
        started = true;
        stopWaiting();
        const ric = window.requestIdleCallback;
        idle = ric ? ric(run, { timeout: 800 }) : window.setTimeout(run, 60);
      };
      // Already on screen (a hash link below it, a short hero) or the reader
      // has begun to scroll: build now. At rest on the hero: let it play.
      // Measured on the section: the canvas is still `hidden` (rect of 0) in
      // the render where this first runs.
      const section = target.closest("section") ?? target;
      const onScroll = () => {
        if (window.scrollY > window.innerHeight * 0.12 || section.getBoundingClientRect().top < window.innerHeight * 0.95) start();
      };
      wait = window.setTimeout(start, 2400);
      window.addEventListener("scroll", onScroll, { passive: true });
      stopWaiting = () => {
        window.clearTimeout(wait);
        window.removeEventListener("scroll", onScroll);
      };
      onScroll();
    };

    // A throwaway context answers "can this device draw it?" without loading
    // three.js, so the pinned stage (and every offset below it) is laid out
    // from the start and never jumps when the scene arrives.
    const webgl = () => {
      const probe = document.createElement("canvas");
      const gl = probe.getContext("webgl2") ?? probe.getContext("webgl");
      gl?.getExtension("WEBGL_lose_context")?.loseContext();
      return Boolean(gl);
    };

    const sync = () => {
      const version = ++generation;
      scene.current?.dispose();
      scene.current = null;
      if (media.matches || !canvas.current || !webgl()) {
        setMode("fallback");
        return;
      }
      setMode("scene");

      whenNear(canvas.current, () => void import("./pipelineScene").then(({ createPipelineScene }) => {
        if (cancelled || version !== generation || !canvas.current) return;
        const instance = createPipelineScene(canvas.current, motion.current, () => {
          scene.current?.dispose();
          scene.current = null;
          setMode("fallback");
        });
        if (!instance) {
          setMode("fallback");
          return;
        }
        scene.current = instance;
      }).catch(() => {
        if (!cancelled && version === generation) setMode("fallback");
      }));
    };

    sync();
    media.addEventListener("change", sync);
    return () => {
      cancelled = true;
      stopWaiting();
      window.cancelIdleCallback?.(idle);
      window.clearTimeout(idle);
      media.removeEventListener("change", sync);
      scene.current?.dispose();
      scene.current = null;
      window.clearTimeout(navigation.current);
    };
  }, []);

  useEffect(() => {
    if (mode !== "fallback") return;
    function restoreCard() {
      const index = returnIndex();
      if (index >= 0) {
        document.getElementById(`module-${modules[index].slug}`)?.scrollIntoView({ block: "start" });
      } else {
        scrollToHash();
      }
    }
    const restore = requestAnimationFrame(restoreCard);
    window.addEventListener("hashchange", restoreCard);
    return () => {
      cancelAnimationFrame(restore);
      window.removeEventListener("hashchange", restoreCard);
    };
  }, [mode]);

  useEffect(() => {
    if (mode !== "scene" || !stage.current) return;
    gsap.registerPlugin(ScrollTrigger);
    const pinned = stage.current;
    const stops = modules.map((_, index) => index / (modules.length - 1));
    const update = ({ progress }: ScrollTrigger) => {
      motion.current.progress = progress;
      const next = Math.round(progress * (modules.length - 1));
      if (next !== motion.current.active) {
        motion.current.active = next;
        setActive(next);
      }
    };
    const trigger = ScrollTrigger.create({
      trigger: pinned,
      start: "top top",
      end: () => `+=${pinned.clientHeight * (modules.length - 1)}`,
      pin: true,
      anticipatePin: 1,
      invalidateOnRefresh: true,
      onUpdate: update,
      onRefresh: update,
      snap: { snapTo: stops, directional: false, inertia: false, delay: 0.16, duration: { min: 0.17, max: 0.42 }, ease: "power2.inOut" },
    });

    const show: Position = (index, instant = false) => {
      const snap = trigger.getTween(true);
      if (snap) snap.kill();
      const y = trigger.start + (trigger.end - trigger.start) * stops[index];
      const lenis = getLenis();
      if (instant) scene.current?.synchronize();
      if (lenis) lenis.scrollTo(y, { immediate: instant, duration: 0.7 });
      else window.scrollTo({ top: y, behavior: instant ? "instant" : "smooth" });
      if (instant) trigger.update();
    };
    position.current = show;

    const restorePosition = () => {
      const index = returnIndex();
      if (index >= 0) show(index, true);
      else scrollToHash();
    };

    // The pin spacer changes the position of every section after the pipeline.
    ScrollTrigger.refresh();
    getLenis()?.resize();
    const restore = requestAnimationFrame(restorePosition);
    window.addEventListener("hashchange", restorePosition);

    return () => {
      cancelAnimationFrame(restore);
      window.removeEventListener("hashchange", restorePosition);
      position.current = null;
      trigger.kill();
    };
  }, [mode]);

  function open(event: MouseEvent<HTMLAnchorElement>, index: number) {
    if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey || event.button !== 0) return;
    if (navigation.current) {
      event.preventDefault();
      return;
    }
    if (!scene.current || !frame.current || !overlay.current || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    event.preventDefault();
    const href = routes.work(modules[index].slug);
    motion.current.opening = index;
    motion.current.openingTime = performance.now();
    const screen = frame.current;
    const flash = overlay.current;
    let navigated = false;
    const go = () => {
      if (navigated) return;
      navigated = true;
      router.push(href);
    };
    navigation.current = window.setTimeout(go, 650);

    try {
      const bounds = scene.current.screenBounds(index);
      const usable = bounds.width > 20 && bounds.height > 20 &&
        bounds.left >= -bounds.width * 0.7 && bounds.left < innerWidth &&
        bounds.top >= -bounds.height * 0.7 && bounds.top < innerHeight;
      const box = usable ? bounds : {
        left: innerWidth * 0.36, top: innerHeight * 0.31,
        width: innerWidth * 0.28, height: innerHeight * 0.26,
      };
      Object.assign(screen.style, {
        left: `${box.left}px`, top: `${box.top}px`,
        width: `${box.width}px`, height: `${box.height}px`,
        backgroundImage: `url("${frame.current.dataset.poster}")`,
      });

      const spread = screen.animate([
        { transform: "translate(0,0) scale(1)", opacity: 0 },
        { transform: "translate(0,0) scale(1)", opacity: 1, offset: 0.23 },
        { transform: `translate(${-box.left}px,${-box.top}px) scale(${innerWidth / box.width},${innerHeight / box.height})`, opacity: 1 },
      ], { duration: 510, easing: "cubic-bezier(.66,0,.2,1)", fill: "forwards" });

      flash.animate([{ opacity: 0 }, { opacity: 1 }, { opacity: 0.91 }], {
        duration: 170, delay: 405, fill: "forwards",
      });
      void spread.finished.then(() => window.setTimeout(go, 60), () => {});
    } catch {
      go();
    }
  }

  const current = modules[active];

  return (
    <>
      <div className="pipeline-static shell" hidden={mode === "scene"}>
        {mode !== "scene" && heading}
        {children}
      </div>
      <div className="pipeline-stage" ref={stage} data-live={mode === "scene" ? "true" : undefined} hidden={mode !== "scene"}>
        {/* The layer the corner turns rotate; the pinned stage itself must not. */}
        <div className="turn-layer" data-turn>
        <div className="pipeline-layout shell">
          {mode === "scene" && heading}
          <div className="pipeline-scene">
            <canvas ref={canvas} className="pipeline-canvas" aria-hidden="true" data-current-cursor />
            <div className="pipeline-tabs" role="group" aria-label={copy.pipeline.modulesLabel}>
              {modules.map((module, index) => (
                <button
                  key={module.slug} type="button" className="module-stop"
                  style={{ "--stop": module.color } as CSSProperties}
                  aria-label={module.label} aria-pressed={active === index}
                  onClick={() => position.current?.(index)}
                >
                  <span aria-hidden="true" />
                </button>
              ))}
            </div>
          </div>
          <div className="pipeline-side" style={{ "--module": current.color } as CSSProperties}>
            <div className="module-panel" key={current.slug} data-module={current.slug} data-lenis-prevent>
              <h3 className="display">{current.label}</h3>
              <p className="module-tagline">{current.tagline}</p>
              <ul className="module-bullets">{current.bullets.map((bullet) => <li key={bullet}>{bullet}</li>)}</ul>
              <p className="module-projects"><span>{copy.pipeline.projects}</span> {current.projects.map(({ data }) => data.name).join(" · ")}</p>
            </div>
            <a className="button button-module pipeline-open" href={routes.work(current.slug)} onClick={(event) => open(event, active)}>
              {copy.pipeline.open}
            </a>
          </div>
        </div>
        </div>
      </div>
      <div ref={frame} className="module-expand" data-poster={previews[current.slug].poster} style={{ "--module": current.color } as CSSProperties} aria-hidden="true" />
      <div ref={overlay} className="module-flash" aria-hidden="true" />
    </>
  );
}

