"use client";

import { useEffect, useRef } from "react";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";

/**
 * Corners between sections, like the turns in the Moki tunnel.
 *
 * Behind the page runs a corridor of grid lines (floor and ceiling in
 * perspective) that moves forward with the scroll. At each section boundary
 * the corridor's camera swings left or right and back, and the sections pan
 * the same way: the one leaving slides and yaws out around its centre, the one
 * arriving pans in from the other side. Directions alternate down the page.
 *
 * Every `[data-turn]` layer, in page order, takes part. A pinned section marks
 * a layer *inside* its pinned frame (a transformed ancestor would break the
 * pin). The triggers refresh after the pins (`refreshPriority: -1`) so every
 * start and end includes the pins' extra scroll: a section only turns once
 * its pin has finished.
 */
export default function Turns() {
  const rig = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    gsap.registerPlugin(ScrollTrigger);
    const layers = Array.from(document.querySelectorAll<HTMLElement>("[data-turn]"));
    const phone = window.matchMedia("(max-width: 760px)").matches;
    const yaw = phone ? 16 : 24;
    const pan = phone ? 22 : 30;
    const after = { refreshPriority: -1 };

    const ctx = gsap.context(() => {
      // The corridor moves forward with the whole page.
      gsap.to(rig.current, {
        "--z": "2400px",
        ease: "none",
        scrollTrigger: { start: 0, end: "max", scrub: true, ...after },
      });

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
        gsap.timeline({ scrollTrigger: corner })
          .to(rig.current, { rotationY: side * 34, x: side * -60, ease: "sine.inOut", duration: 0.5 })
          .to(rig.current, { rotationY: 0, x: 0, ease: "sine.inOut", duration: 0.5 });
      });
    });

    return () => ctx.revert();
  }, []);

  return (
    <div className="tunnel" aria-hidden="true">
      <div className="tunnel-rig" ref={rig}>
        <div className="tunnel-plane tunnel-floor" />
        <div className="tunnel-plane tunnel-ceiling" />
      </div>
    </div>
  );
}
