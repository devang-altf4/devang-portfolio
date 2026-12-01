"use client";

import { useEffect, useRef } from "react";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";

/**
 * Corners between sections, like the turns in the Moki tunnel.
 *
 * Behind the page runs a corridor of grid lines, drawn on one screen-sized
 * canvas: floor and ceiling rungs coming toward the viewer as the page scrolls,
 * rails converging on a vanishing point. At each section boundary the camera
 * swings left or right and back (the vanishing point slides and the rails
 * skew), and the sections pan the same way: the one leaving slides and yaws
 * out around its centre, the one arriving pans in from the other side.
 *
 * The corridor is a 2D canvas on purpose. It was first built as two huge 3D
 * planes in CSS, and on phones those exhausted GPU memory: Chrome stopped
 * painting tiles and the page went black. A canvas costs one screen of pixels
 * and redraws only when the scroll moves it.
 *
 * Every `[data-turn]` layer, in page order, takes part. A pinned section marks
 * a layer *inside* its pinned frame (a transformed ancestor would break the
 * pin). The triggers refresh after the pins (`refreshPriority: -1`) so every
 * start and end includes the pins' extra scroll: a section only turns once
 * its pin has finished.
 */
export default function Turns() {
  const canvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    gsap.registerPlugin(ScrollTrigger);
    const canvas = canvasRef.current!;
    const g = canvas.getContext("2d")!;
    const layers = Array.from(document.querySelectorAll<HTMLElement>("[data-turn]"));
    const phone = window.matchMedia("(max-width: 760px)").matches;
    const yaw = phone ? 16 : 24;
    const pan = phone ? 22 : 30;
    const after = { refreshPriority: -1 };

    // The camera: `swing` -1…1 at a corner, `travel` 0…1 down the page.
    const cam = { swing: 0, travel: 0 };
    let raf = 0;
    let w = 0;
    let h = 0;

    const size = () => {
      // Faint lines in the background: no need for full device resolution.
      const dpr = Math.min(window.devicePixelRatio || 1, phone ? 1 : 1.5);
      w = window.innerWidth;
      h = window.innerHeight;
      canvas.width = Math.round(w * dpr);
      canvas.height = Math.round(h * dpr);
      g.setTransform(dpr, 0, 0, dpr, 0, 0);
      draw();
    };

    function draw() {
      raf = 0;
      g.clearRect(0, 0, w, h);
      const vx = w / 2 + cam.swing * w * 0.32;
      const vy = h / 2;
      const skew = cam.swing * w * 0.55;

      // Rungs: horizontal lines on floor and ceiling, moving toward the viewer.
      const rungs = 14;
      const phase = (cam.travel * 60) % 1;
      for (let i = 0; i < rungs; i++) {
        const depth = (i + 1 - phase) / rungs; // 1 = near, → 0 = far
        const spread = Math.pow(depth, 2.2);
        const dy = spread * h * 0.62;
        const reach = spread * w * 1.4;
        const alpha = 0.05 + spread * 0.32;
        g.strokeStyle = `rgba(250, 204, 21, ${alpha})`;
        g.lineWidth = 1;
        for (const y of [vy + dy, vy - dy]) {
          g.beginPath();
          g.moveTo(vx - reach + skew * spread, y);
          g.lineTo(vx + reach + skew * spread, y);
          g.stroke();
        }
      }

      // Rails: lines from the vanishing point out to the floor and ceiling edges.
      g.strokeStyle = "rgba(167, 139, 250, 0.2)";
      for (let i = -6; i <= 6; i++) {
        const x = vx + i * w * 0.22 + skew;
        for (const y of [h * 1.15, -h * 0.15]) {
          g.beginPath();
          g.moveTo(vx, vy);
          g.lineTo(x, y);
          g.stroke();
        }
      }
    }

    const request = () => {
      if (!raf) raf = requestAnimationFrame(draw);
    };

    size();
    window.addEventListener("resize", size);

    const ctx = gsap.context(() => {
      // The corridor moves forward with the whole page.
      gsap.to(cam, { travel: 1, ease: "none", onUpdate: request, scrollTrigger: { start: 0, end: "max", scrub: true, ...after } });

      layers.forEach((layer, index) => {
        const next = layers[index + 1];
        if (!next) return;
        const nextSection = next.closest("section") ?? next;
        const side = index % 2 === 0 ? -1 : 1;
        // One stretch of scroll per corner, shared by everything that turns:
        // the next section's approach. The page can't scroll the last section
        // to the top, so that corner completes with it 40% down the screen.
        const last = index === layers.length - 2;
        const corner = { trigger: nextSection, start: "top bottom", end: last ? "top 40%" : "top top", scrub: true, ...after };

        gsap.fromTo(layer, { rotationY: 0, xPercent: 0, scale: 1, opacity: 1 }, {
          rotationY: -side * yaw,
          xPercent: side * pan,
          scale: 0.94,
          opacity: 0.25,
          transformPerspective: 1600,
          transformOrigin: "50% 50%",
          ease: "power1.in",
          immediateRender: false,
          scrollTrigger: corner,
        });

        gsap.fromTo(next, {
          rotationY: side * yaw,
          xPercent: -side * pan,
          scale: 0.94,
          opacity: 0.25,
          transformPerspective: 1600,
          transformOrigin: "50% 50%",
        }, {
          rotationY: 0,
          xPercent: 0,
          scale: 1,
          opacity: 1,
          ease: "power1.out",
          scrollTrigger: corner,
        });

        // The corridor swings the same way and straightens out again.
        gsap.timeline({ scrollTrigger: corner, onUpdate: request })
          .to(cam, { swing: -side, ease: "sine.inOut", duration: 0.5 })
          .to(cam, { swing: 0, ease: "sine.inOut", duration: 0.5 });
      });
    });

    return () => {
      ctx.revert();
      cancelAnimationFrame(raf);
      window.removeEventListener("resize", size);
    };
  }, []);

  return (
    <div className="tunnel" aria-hidden="true">
      <canvas ref={canvasRef} />
    </div>
  );
}
