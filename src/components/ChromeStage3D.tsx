"use client";

import { useEffect, useRef } from "react";
import { reportStageProgress } from "./ready";

/**
 * Continuous 192-Frame Scroll-Scrubbed 3D Dark Silicon Flythrough
 * (`/media/silicon/frames/001.webp` .. `192.webp`).
 *
 * Stitched seamlessly via ffmpeg (`xfade` + corner delogo) from 3 custom Google Flow
 * 1080p Black · Electric Yellow · Deep Purple studio clips:
 *  - 0% -> 34%:  Machined matte-black titanium dark-silicon core with pulsing electric-yellow
 *                circuit traces, royal-purple rim lighting, and gold/violet bokeh.
 *  - 34% -> 68%: Pitch-black obsidian optical chamber lined with smoked-glass prisms refracting
 *                electric-yellow laser filaments under deep neon-purple spotlights.
 *  - 68% -> 100%: Mirror-black obsidian horizon with a glowing electric-yellow arc beneath a
 *                deep ultraviolet-purple nebula sky for the `SAY HELLO` finale.
 *
 * Uses priority progressive keyframe preloading, damped sub-frame alpha cross-blending,
 * and subtle pointer camera parallax for silky 60fps scrubbing on desktop and mobile.
 */

const FRAME_COUNT = 192;
const FRAME_DIR = "/media/silicon/frames";
const PRIORITY_KEYFRAMES = 28;

export default function ChromeStage3D() {
  const canvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    const ctx = canvas?.getContext("2d", { alpha: false });
    if (!canvas || !ctx) return;

    const images: HTMLImageElement[] = new Array(FRAME_COUNT);
    const loaded: boolean[] = new Array(FRAME_COUNT).fill(false);

    let scrollTarget = 0;
    let scrollCurrent = 0;
    const pointerTarget = { x: 0, y: 0 };
    const pointerCurrent = { x: 0, y: 0 };
    let raf = 0;
    let active = true;
    let lastWidth = 0;
    let lastHeight = 0;
    let loadedCount = 0;

    const getNearestLoadedIndex = (want: number): number => {
      if (loaded[want]) return want;
      for (let d = 1; d < FRAME_COUNT; d++) {
        if (want - d >= 0 && loaded[want - d]) return want - d;
        if (want + d < FRAME_COUNT && loaded[want + d]) return want + d;
      }
      return -1;
    };

    const drawCover = (img: HTMLImageElement, alpha: number) => {
      const cw = canvas.width;
      const ch = canvas.height;
      const baseScale = Math.max(cw / img.naturalWidth, ch / img.naturalHeight) * 1.035;
      const w = img.naturalWidth * baseScale;
      const h = img.naturalHeight * baseScale;
      const px = (cw - w) / 2 + pointerCurrent.x * -14;
      const py = (ch - h) / 2 + pointerCurrent.y * -9;

      ctx.globalAlpha = alpha;
      ctx.drawImage(img, px, py, w, h);
    };

    const drawFrame = () => {
      const floatFrame = scrollCurrent * (FRAME_COUNT - 1);
      const baseIdx = Math.min(FRAME_COUNT - 1, Math.max(0, Math.floor(floatFrame)));
      const nextIdx = Math.min(FRAME_COUNT - 1, baseIdx + 1);
      const frac = floatFrame - baseIdx;

      const idxA = getNearestLoadedIndex(baseIdx);
      if (idxA === -1) return;

      drawCover(images[idxA], 1);
      if (loaded[nextIdx] && nextIdx !== idxA && frac > 0.02) {
        drawCover(images[nextIdx], frac);
      }
      ctx.globalAlpha = 1;
    };

    const resize = () => {
      const vw = window.innerWidth;
      const vh = window.innerHeight;
      if (vw === lastWidth && Math.abs(vh - lastHeight) < 110) return;
      lastWidth = vw;
      lastHeight = vh;
      const dpr = Math.min(window.devicePixelRatio || 1, vw < 768 ? 1.5 : 2);
      canvas.width = Math.round(vw * dpr);
      canvas.height = Math.round(vh * dpr);
      drawFrame();
    };

    const tick = () => {
      if (!active) return;
      const ds = scrollTarget - scrollCurrent;
      const dx = pointerTarget.x - pointerCurrent.x;
      const dy = pointerTarget.y - pointerCurrent.y;

      scrollCurrent += ds * 0.1;
      pointerCurrent.x += dx * 0.06;
      pointerCurrent.y += dy * 0.06;

      drawFrame();

      if (Math.abs(ds) > 0.00018 || Math.abs(dx) > 0.001 || Math.abs(dy) > 0.001) {
        raf = requestAnimationFrame(tick);
      } else {
        raf = 0;
      }
    };

    const scheduleTick = () => {
      if (!raf) raf = requestAnimationFrame(tick);
    };

    // Priority order: keyframes first across the entire 192-frame flight, then fill all intermediates
    const order: number[] = [];
    const seen = new Set<number>();
    for (const step of [12, 4, 1]) {
      for (let i = 0; i < FRAME_COUNT; i += step) {
        if (!seen.has(i)) {
          seen.add(i);
          order.push(i);
        }
      }
    }

    let cursor = 0;
    const CONCURRENCY = 10;

    const loadNext = () => {
      if (!active || cursor >= order.length) return;
      const idx = order[cursor++];
      const img = new Image();
      img.decoding = "async";
      img.onload = () => {
        loaded[idx] = true;
        loadedCount++;
        if (loadedCount <= PRIORITY_KEYFRAMES) {
          reportStageProgress(loadedCount / PRIORITY_KEYFRAMES);
        }
        scheduleTick();
        loadNext();
      };
      img.onerror = () => {
        loadedCount++;
        if (loadedCount <= PRIORITY_KEYFRAMES) {
          reportStageProgress(loadedCount / PRIORITY_KEYFRAMES);
        }
        loadNext();
      };
      img.src = `${FRAME_DIR}/${String(idx + 1).padStart(3, "0")}.webp`;
      images[idx] = img;
    };

    for (let c = 0; c < CONCURRENCY; c++) {
      loadNext();
    }

    const onScroll = () => {
      const maxScroll = Math.max(
        1,
        document.documentElement.scrollHeight - window.innerHeight
      );
      scrollTarget = Math.min(1, Math.max(0, window.scrollY / maxScroll));
      scheduleTick();
    };

    const onPointerMove = (e: PointerEvent) => {
      pointerTarget.x = (e.clientX / window.innerWidth) * 2 - 1;
      pointerTarget.y = (e.clientY / window.innerHeight) * 2 - 1;
      scheduleTick();
    };

    resize();
    onScroll();
    scrollCurrent = scrollTarget;

    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("pointermove", onPointerMove, { passive: true });
    window.addEventListener("resize", resize);

    return () => {
      active = false;
      cancelAnimationFrame(raf);
      window.removeEventListener("scroll", onScroll);
      window.removeEventListener("pointermove", onPointerMove);
      window.removeEventListener("resize", resize);
    };
  }, []);

  return (
    <div
      className="pointer-events-none fixed inset-0 z-0 overflow-hidden bg-ink"
      aria-hidden="true"
    >
      <canvas ref={canvasRef} className="h-full w-full object-cover" />
      {/* Whisper-light edge vignette only — preserves the raw studio Black/Yellow/Purple art */}
      <div
        className="pointer-events-none absolute inset-0 bg-[radial-gradient(circle_at_50%_50%,rgba(5,4,10,0.04)_0%,rgba(5,4,10,0.46)_100%)]"
        aria-hidden
      />
    </div>
  );
}
