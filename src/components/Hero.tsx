"use client";

import { useEffect, useRef, useState } from "react";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { profile } from "@/content/site";
import { pageReady } from "./ready";

/**
 * Pure Minimalist Hero (EDL-inspired).
 *
 * Over 85% of the viewport stays completely open to the twilight architectural
 * pavilion. Dead-centered luminous wordmark + single quiet subtitle + pulsing
 * `SCROLL DOWN` cue that fades immediately on scroll.
 */
export default function Hero() {
  const sectionRef = useRef<HTMLElement>(null);
  const titleRef = useRef<HTMLDivElement>(null);
  const tiltRef = useRef<HTMLDivElement>(null);
  const [ready, setReady] = useState(false);
  const [hasScrolled, setHasScrolled] = useState(false);

  useEffect(() => {
    let cancelled = false;
    pageReady.then(() => {
      if (!cancelled) setReady(true);
    });
    return () => {
      cancelled = true;
    };
  }, []);

  useEffect(() => {
    const onScroll = () => setHasScrolled(window.scrollY > 40);
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  // Gentle 3D tilt following cursor on desktop fine pointers
  useEffect(() => {
    if (!window.matchMedia("(pointer: fine) and (prefers-reduced-motion: no-preference)").matches) {
      return;
    }
    const el = tiltRef.current;
    if (!el) return;

    const target = { nx: 0, ny: 0 };
    const cur = { nx: 0, ny: 0 };
    let raf = 0;

    const onMove = (e: PointerEvent) => {
      target.nx = (e.clientX / window.innerWidth - 0.5) * 2;
      target.ny = (e.clientY / window.innerHeight - 0.5) * 2;
    };

    const tick = () => {
      cur.nx += (target.nx - cur.nx) * 0.06;
      cur.ny += (target.ny - cur.ny) * 0.06;
      el.style.transform = `rotateY(${(cur.nx * 7).toFixed(2)}deg) rotateX(${(-cur.ny * 5).toFixed(2)}deg)`;
      raf = requestAnimationFrame(tick);
    };

    window.addEventListener("pointermove", onMove, { passive: true });
    raf = requestAnimationFrame(tick);
    return () => {
      window.removeEventListener("pointermove", onMove);
      cancelAnimationFrame(raf);
    };
  }, []);

  // Smooth scroll dissolve as the camera enters the glass atrium (separate outer ref from `.hero-fade`)
  useEffect(() => {
    gsap.registerPlugin(ScrollTrigger);
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const ctx = gsap.context(() => {
      gsap.fromTo(
        titleRef.current,
        { y: 0, scale: 1, opacity: 1 },
        {
          y: -48,
          scale: 0.94,
          opacity: 0,
          ease: "none",
          scrollTrigger: {
            trigger: sectionRef.current,
            start: "top top",
            end: "75% top",
            scrub: true,
          },
        }
      );
    }, sectionRef);
    return () => ctx.revert();
  }, []);

  return (
    <section
      ref={sectionRef}
      id="top"
      className="relative z-10 flex h-[100svh] w-full flex-col items-center justify-center overflow-hidden px-6 text-center"
    >
      <div
        ref={titleRef}
        className="flex flex-col items-center [perspective:1400px]"
      >
        <div
          className={`hero-fade flex flex-col items-center [transform-style:preserve-3d] ${
            ready ? "is-ready" : ""
          }`}
        >
          <div
            ref={tiltRef}
            className="transition-transform duration-75 ease-out [transform-style:preserve-3d]"
          >
            <h1 className="display chrome-text text-[clamp(2.4rem,8vw,6.8rem)]">
              {profile.name}
            </h1>
            <p className="font-tech mt-4 text-[11px] font-medium tracking-[0.3em] text-paper/88 uppercase [text-shadow:0_2px_20px_rgba(5,4,10,0.95)] sm:mt-5 sm:text-xs">
              {profile.role} <span className="text-amber">·</span> {profile.location}
            </p>
          </div>
        </div>
      </div>

      {/* Quiet pulsing bottom scroll prompt (fades immediately on scroll) */}
      <div
        className={`pointer-events-none absolute bottom-[13svh] left-1/2 -translate-x-1/2 transition-opacity duration-500 ${
          ready && !hasScrolled ? "opacity-100" : "opacity-0"
        }`}
      >
        <span className="font-tech scroll-cue block text-[10px] font-medium tracking-[0.3em] text-amber uppercase sm:text-[11px]">
          Scroll down
        </span>
      </div>
    </section>
  );
}
