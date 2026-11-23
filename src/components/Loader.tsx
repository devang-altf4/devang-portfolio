"use client";

import { useEffect, useRef, useState } from "react";
import { profile } from "@/content/site";
import { markPageReady, subscribeStageProgress } from "./ready";

/**
 * High-Energy Flashy Wordmark Ring & Twin-Wave Shockwave Burst Loader
 * (AXTRAIT Preloader DNA turned up to 11 in Black · Electric Yellow · Neon Purple):
 *
 *  1. Bold `Syne 800` wordmark (`DEVANG GUPTA`) sits as a sleek ghost with a subtle
 *     purple/yellow chromatic split shimmer.
 *  2. Dual counter-rotating energy rings (Electric Yellow outer gauge 0->100% +
 *     Neon Purple inner plasma orbit with glowing spark nodes) lock at center while
 *     the blazing electric-yellow wordmark & a laser sheen sweep unclip outward.
 *  3. Oversized `Chakra Petch` numeric counter races `000 -> 100` above a dual
 *     purple-to-yellow plasma filament bar.
 *  4. At `100%`: crisp white-gold charge flash -> twin staggered shockwaves
 *     (Neon Purple wave followed 65ms later by blazing Electric Yellow disc burst)
 *     -> razor-sharp circular radial iris punches open straight onto the live video world!
 *
 * Plays cleanly on every first load AND every browser refresh.
 */

const RING_R = 45;
const RING_C = 2 * Math.PI * RING_R;

const easeOutExpo = (t: number) => (t >= 1 ? 1 : 1 - Math.pow(2, -10 * t));
const easeInOutCubic = (t: number) =>
  t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;

export default function Loader() {
  const [mounted, setMounted] = useState(true);
  const root = useRef<HTMLDivElement>(null);
  const mark = useRef<HTMLDivElement>(null);
  const bright = useRef<HTMLDivElement>(null);
  const sheen = useRef<HTMLSpanElement>(null);
  const ring = useRef<SVGCircleElement>(null);
  const bar = useRef<HTMLSpanElement>(null);
  const count = useRef<HTMLSpanElement>(null);
  const burstPurple = useRef<HTMLDivElement>(null);
  const burstYellow = useRef<HTMLDivElement>(null);
  const shockRing = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const el = root.current;
    if (!el) return;

    const html = document.documentElement;
    html.style.overflow = "hidden";

    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    let raf = 0;
    const timers: number[] = [];

    const finishUnmount = () => {
      html.style.overflow = "";
      markPageReady();
      setMounted(false);
    };

    if (reduced) {
      el.style.transition = "opacity 240ms ease";
      el.style.opacity = "0";
      markPageReady();
      html.style.overflow = "";
      timers.push(window.setTimeout(() => setMounted(false), 260));
      return () => {
        timers.forEach(clearTimeout);
        html.style.overflow = "";
      };
    }

    requestAnimationFrame(() => {
      el.classList.add("is-on");
    });

    const setProgress = (p: number) => {
      const clamped = Math.max(0, Math.min(1, p));
      const sideInset = (1 - clamped) * 50;
      if (bright.current) {
        bright.current.style.clipPath = `inset(-120% ${sideInset}% -120% ${sideInset}%)`;
      }
      if (sheen.current) {
        sheen.current.style.left = `${clamped * 100}%`;
        sheen.current.style.opacity = clamped > 0.04 && clamped < 0.98 ? "1" : "0";
      }
      if (ring.current) {
        ring.current.style.strokeDashoffset = String(RING_C * (1 - clamped));
      }
      if (bar.current) {
        bar.current.style.transform = `scaleX(${clamped})`;
      }
      if (count.current) {
        count.current.textContent = String(Math.round(clamped * 100)).padStart(3, "0");
      }
    };

    setProgress(0);

    let stageReady = false;
    const unsub = subscribeStageProgress((sp) => {
      if (sp >= 0.99) stageReady = true;
    });

    const RUN = 1650;
    const start = performance.now();
    let exited = false;

    const exit = () => {
      if (exited) return;
      exited = true;

      const box = mark.current?.getBoundingClientRect();
      const cx = box ? box.left + box.width * 0.5 : window.innerWidth * 0.5;
      const cy = box ? box.top + box.height * 0.5 : window.innerHeight * 0.5;
      const disc = Math.max(54, (box?.height ?? 72) * 1.15);
      const far = Math.hypot(
        Math.max(cx, window.innerWidth - cx),
        Math.max(cy, window.innerHeight - cy)
      );

      for (const layer of [burstPurple.current, burstYellow.current, shockRing.current]) {
        if (!layer) continue;
        layer.style.left = `${cx}px`;
        layer.style.top = `${cy}px`;
        layer.style.width = `${disc}px`;
        layer.style.height = `${disc}px`;
      }

      el.classList.add("is-exit");
      html.style.overflow = "";
      timers.push(window.setTimeout(() => markPageReady(), 340));

      const t0 = performance.now();
      const BURST = 620;
      const OPEN = 720;

      const step = (now: number) => {
        const e = now - t0;

        // Wave 1: Neon Purple shockwave expands first
        const sp = easeOutExpo(Math.min(1, e / BURST));
        if (burstPurple.current) {
          burstPurple.current.style.transform = `translate(-50%, -50%) scale(${
            1 + sp * ((far * 2.25) / disc - 1)
          })`;
        }

        // Outer glowing kinetic ring pulse
        if (shockRing.current) {
          const sr = easeOutExpo(Math.min(1, e / (BURST * 0.85)));
          shockRing.current.style.transform = `translate(-50%, -50%) scale(${
            1 + sr * ((far * 2.4) / disc - 1)
          })`;
          shockRing.current.style.opacity = String(Math.max(0, 1 - sr * 1.15));
        }

        // Wave 2 (staggered 65ms): Blazing Electric Yellow disc burst
        const ey = Math.max(0, e - 65);
        const sy = easeOutExpo(Math.min(1, ey / (BURST * 0.92)));
        if (burstYellow.current) {
          burstYellow.current.style.transform = `translate(-50%, -50%) scale(${
            sy > 0 ? 0.6 + sy * ((far * 2.2) / disc - 0.6) : 0
          })`;
        }

        // Razor-clean circular iris hole opens straight onto the live video world
        const o = Math.max(0, e - BURST * 0.56) / OPEN;
        if (o > 0) {
          const r = easeInOutCubic(Math.min(1, o)) * far * 1.08;
          const mask = `radial-gradient(circle at ${cx}px ${cy}px, transparent ${r}px, #000 ${r + 1.5}px)`;
          el.style.maskImage = mask;
          el.style.webkitMaskImage = mask;
        }

        if (o >= 1) {
          finishUnmount();
          return;
        }
        raf = requestAnimationFrame(step);
      };
      raf = requestAnimationFrame(step);
    };

    let finished = false;
    const tick = (now: number) => {
      const elapsed = now - start - 220;
      const t = Math.max(0, Math.min(1, elapsed / RUN));
      let p = easeInOutCubic(t);
      if (!stageReady && elapsed < 2100) {
        p = Math.min(p, 0.92);
      }
      setProgress(p);
      if (p >= 1 && !finished) {
        finished = true;
        el.classList.add("is-charged");
        timers.push(window.setTimeout(exit, 190));
        return;
      }
      raf = requestAnimationFrame(tick);
    };

    raf = requestAnimationFrame(tick);
    timers.push(window.setTimeout(finishUnmount, 5000));

    return () => {
      unsub();
      cancelAnimationFrame(raf);
      timers.forEach(clearTimeout);
      html.style.overflow = "";
    };
  }, []);

  if (!mounted) return null;

  return (
    <div ref={root} className="dg-loader" role="status" aria-label={`Loading ${profile.name}`}>
      {/* Dynamic purple + yellow ambient plasma glow */}
      <div className="dg-loader-aura" aria-hidden />

      {/* Center Flashy Wordmark + Dual Plasma Gauge Rings */}
      <div ref={mark} className="dg-loader-mark">
        {/* Chromatic purple offset ghost */}
        <div className="dg-loader-word dg-loader-ghost-purple" aria-hidden="true">
          {profile.name}
        </div>
        {/* Base dark ghost */}
        <div className="dg-loader-word dg-loader-ghost" aria-hidden="true">
          {profile.name}
        </div>
        {/* Bright electric-yellow -> white unclipping layer */}
        <div ref={bright} className="dg-loader-word dg-loader-bright" aria-hidden="true">
          {profile.name}
          <span ref={sheen} className="dg-loader-sheen" />
        </div>

        {/* Dual Counter-Rotating Plasma Rings */}
        <svg className="dg-loader-ring" viewBox="0 0 100 100" aria-hidden="true">
          {/* Outer purple track */}
          <circle cx="50" cy="50" r={RING_R} className="dg-loader-ring-track" />
          {/* Inner fast-spinning purple plasma arc */}
          <circle
            cx="50"
            cy="50"
            r="36"
            className="dg-loader-ring-inner"
            strokeDasharray="48 26 12 26"
          />
          {/* Outer electric-yellow filling gauge */}
          <circle
            ref={ring}
            cx="50"
            cy="50"
            r={RING_R}
            className="dg-loader-ring-fill"
            strokeDasharray={RING_C}
            strokeDashoffset={RING_C}
          />
        </svg>
      </div>

      {/* Flashy Kinetic Counter + Dual-Tone Plasma Bar */}
      <div className="dg-loader-meta" aria-hidden="true">
        <div className="flex w-full items-end justify-between gap-4">
          <span className="font-tech text-[10px] tracking-[0.34em] text-purple uppercase sm:text-[11px]">
            {`${profile.role} // ${profile.location}`}
          </span>
          <span ref={count} className="dg-loader-count">
            000
          </span>
        </div>
        <span className="dg-loader-line">
          <span ref={bar} />
        </span>
      </div>

      {/* Staggered Twin Shockwave Burst Layers (Purple -> Electric Yellow + Outer Ring) */}
      <div ref={shockRing} className="dg-loader-shockring" aria-hidden="true" />
      <div ref={burstPurple} className="dg-loader-burst-purple" aria-hidden="true" />
      <div ref={burstYellow} className="dg-loader-burst-yellow" aria-hidden="true" />
    </div>
  );
}
