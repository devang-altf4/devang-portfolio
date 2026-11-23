"use client";

import { useEffect, useState } from "react";
import { profile } from "@/content/site";
import { getLenis } from "./SmoothScroll";

/**
 * Minimal Floating Pill Navigation (EDL-inspired).
 *
 * - Zero full-width bar, zero heavy header band, zero mobile hamburger drawer.
 * - Top-left mini wordmark fades in only after scrolling past the Hero.
 * - Single frosted floating pill capsule (`APPROACH — WORK — CONTACT`) sits
 *   top-right on desktop and centered cleanly near the top on mobile.
 */
export default function Nav() {
  const [scrolled, setScrolled] = useState(false);

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 140);
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  const jump = (e: React.MouseEvent<HTMLAnchorElement>, hash: string) => {
    const target = document.querySelector(hash);
    if (!target) return;
    e.preventDefault();
    const lenis = getLenis();
    if (lenis) {
      lenis.scrollTo(target as HTMLElement, { duration: 1.15 });
    } else {
      target.scrollIntoView({ behavior: "smooth" });
    }
  };

  return (
    <header className="pointer-events-none fixed inset-x-0 top-0 z-50">
      {/* Mini brand wordmark: hidden at Hero, fades in smoothly once scrolled */}
      <a
        href="#top"
        onClick={(e) => jump(e, "#top")}
        className={`pointer-events-auto fixed left-1/2 top-4 -translate-x-1/2 font-display text-[11px] font-semibold tracking-[0.26em] text-paper/90 uppercase transition-all duration-500 hover:text-amber sm:left-6 sm:top-6 sm:translate-x-0 sm:text-xs ${
          scrolled
            ? "opacity-100"
            : "pointer-events-none opacity-0"
        }`}
      >
        {profile.name}
      </a>

      {/* Single floating frosted glass pill capsule */}
      <nav
        aria-label="Primary navigation"
        className={`nav-pill pointer-events-auto fixed left-1/2 flex -translate-x-1/2 items-center gap-3 rounded-full px-4 py-2 text-[10px] tracking-[0.2em] text-paper/85 uppercase transition-all duration-500 sm:left-auto sm:right-6 sm:top-5 sm:translate-x-0 sm:gap-3.5 sm:px-5 sm:py-2.5 sm:text-[11px] ${
          scrolled ? "top-11 sm:top-5" : "top-5"
        }`}
      >
        <a
          href="#capabilities"
          onClick={(e) => jump(e, "#capabilities")}
          className="transition-colors duration-200 hover:text-amber"
        >
          Approach
        </a>
        <span
          className="h-px w-4 bg-gradient-to-r from-transparent via-purple/70 to-transparent sm:w-5"
          aria-hidden
        />
        <a
          href="#work"
          onClick={(e) => jump(e, "#work")}
          className="transition-colors duration-200 hover:text-amber"
        >
          Work
        </a>
        <span
          className="h-px w-4 bg-gradient-to-r from-transparent via-purple/70 to-transparent sm:w-5"
          aria-hidden
        />
        <a
          href="#contact"
          onClick={(e) => jump(e, "#contact")}
          className="transition-colors duration-200 hover:text-amber"
        >
          Contact
        </a>
      </nav>
    </header>
  );
}
