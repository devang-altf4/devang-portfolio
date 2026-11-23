"use client";

import { useEffect, useRef } from "react";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { capabilities } from "@/content/site";

/**
 * Pure Floating Editorial Statement.
 *
 * Desktop (`md+`): Asymmetric 2-column split (3-line Syne 800 display statement on left,
 * concise narrative + 4 disciplines on right).
 * Mobile (`< md`): Ultra-clean, breathable single-sentence framing with soft radial contrast
 * cushion and zero horizontal overflow/clipping over the glowing dark-silicon core.
 */
export default function Capabilities() {
  const sectionRef = useRef<HTMLElement>(null);
  const contentRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    gsap.registerPlugin(ScrollTrigger);
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;

    const ctx = gsap.context(() => {
      const tl = gsap.timeline({
        scrollTrigger: {
          trigger: sectionRef.current,
          start: "top 80%",
          end: "bottom 20%",
          scrub: true,
        },
      });

      tl.fromTo(
        contentRef.current,
        { opacity: 0, y: 42 },
        { opacity: 1, y: 0, duration: 0.32, ease: "none" }
      )
        .to(contentRef.current, { opacity: 1, y: 0, duration: 0.38, ease: "none" })
        .to(contentRef.current, { opacity: 0, y: -38, duration: 0.3, ease: "none" });
    }, sectionRef);

    return () => ctx.revert();
  }, []);

  return (
    <section
      ref={sectionRef}
      id="capabilities"
      aria-label="Approach"
      className="relative z-10 h-[135svh] bg-transparent lg:h-[165svh]"
    >
      <div className="sticky top-0 flex h-[100svh] w-full items-center justify-center overflow-hidden px-5 sm:px-10 lg:px-[10vw]">
        {/* Whisper-soft mobile radial readability halo so bright yellow core traces never clash with copy */}
        <div
          className="pointer-events-none absolute inset-0 bg-[radial-gradient(circle_at_50%_52%,rgba(5,4,10,0.72)_0%,rgba(5,4,10,0.28)_52%,transparent_80%)] md:hidden"
          aria-hidden
        />

        <div
          ref={contentRef}
          className="relative z-10 grid w-full max-w-6xl items-center gap-6 md:grid-cols-12 md:gap-12"
        >
          {/* Left: Crisp 3-line display statement (mobile-safe sizing, zero horizontal clipping) */}
          <div className="min-w-0 text-center md:col-span-7 md:text-left">
            <h2 className="display chrome-text text-[clamp(1.55rem,6.6vw,3.45rem)] leading-[1.06] tracking-[-0.02em]">
              <span className="block sm:whitespace-nowrap">I Build</span>
              <span className="block sm:whitespace-nowrap">Things That</span>
              <span className="block sm:whitespace-nowrap">Do Things.</span>
            </h2>
          </div>

          {/* Right: Breathable editorial copy (concise 1-paragraph mobile, fuller desktop) */}
          <div className="mx-auto max-w-sm min-w-0 text-center [text-shadow:0_2px_20px_rgba(5,4,10,0.95)] md:mx-0 md:max-w-md md:col-span-5 md:text-left">
            <p className="text-sm leading-relaxed text-paper/92 sm:text-base md:text-lg md:text-amber">
              Full-stack &amp; AI engineer in Mumbai crafting real-time voice agents, multi-agent
              CRMs, mobile apps, and cinematic web experiences.
            </p>
            <p className="mt-4 hidden text-sm leading-relaxed text-paper/85 sm:block md:text-[15px]">
              From shipping React Native apps to Google Play and streaming full-duplex Hinglish
              voice agents over WebSockets, to scroll-driven interfaces tuned for every screen.
            </p>
            <p className="font-tech mt-5 text-[10px] tracking-[0.26em] text-amber/90 uppercase md:mt-6 md:text-[11px] md:text-purple/95">
              {capabilities.map((c) => c.word).join("  ·  ")}
            </p>
          </div>
        </div>
      </div>
    </section>
  );
}
