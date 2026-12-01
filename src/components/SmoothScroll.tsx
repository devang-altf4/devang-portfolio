"use client";

import { useEffect, type ReactNode } from "react";
import Lenis from "lenis";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";

let instance: Lenis | null = null;

export function getLenis() {
  return instance;
}

export function scrollToHash() {
  const target = document.getElementById(location.hash.slice(1));
  if (!target) return;

  if (instance) {
    instance.resize();
    instance.scrollTo(target, { immediate: true });
  } else {
    target.scrollIntoView({ block: "start", behavior: "instant" });
  }
  ScrollTrigger.update();
}

export default function SmoothScroll({ children }: { children: ReactNode }) {
  useEffect(() => {
    gsap.registerPlugin(ScrollTrigger);
    const preference = window.matchMedia("(prefers-reduced-motion: reduce)");
    let lenis: Lenis | null = null;
    const tick = (time: number) => lenis?.raf(time * 1000);
    const sync = () => {
      if (preference.matches) {
        lenis?.destroy();
        lenis = instance = null;
      } else if (!lenis) {
        lenis = new Lenis({
          duration: 1.05,
          easing: (t) => Math.min(1, 1.001 - Math.pow(2, -10 * t)),
          smoothWheel: true,
        });
        lenis.on("scroll", ScrollTrigger.update);
        instance = lenis;
      }
    };
    sync();
    preference.addEventListener("change", sync);
    gsap.ticker.add(tick);
    gsap.ticker.lagSmoothing(0);

    const onAnchorClick = (event: MouseEvent) => {
      if (event.defaultPrevented || event.button !== 0 ||
        event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
      const anchor = (event.target as Element | null)?.closest<HTMLAnchorElement>("a[href]");
      if (!anchor || anchor.target || anchor.hasAttribute("download")) return;
      const url = new URL(anchor.href);
      if (url.origin !== location.origin || url.pathname !== location.pathname || !url.hash) return;
      if (!document.getElementById(url.hash.slice(1))) return;
      event.preventDefault();
      if (url.href !== location.href) history.pushState(null, "", url);
      ScrollTrigger.refresh();
      scrollToHash();
    };
    document.addEventListener("click", onAnchorClick, true);

    const refresh = () => ScrollTrigger.refresh();
    window.addEventListener("load", refresh);
    return () => {
      document.removeEventListener("click", onAnchorClick, true);
      window.removeEventListener("load", refresh);
      preference.removeEventListener("change", sync);
      gsap.ticker.remove(tick);
      lenis?.destroy();
      instance = null;
    };
  }, []);

  return <>{children}</>;
}
