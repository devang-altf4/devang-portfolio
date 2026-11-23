"use client";

import { useEffect, useRef } from "react";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";

/**
 * Unobstructed 3D Architectural Gallery Push Window.
 *
 * Clears the foreground cards so the reader flies directly down the scroll-scrubbed
 * 3D architectural gallery corridor (`ChromeStage3D`) while the section headline
 * glides toward the camera in 3D perspective.
 */
export default function ScrubVideo({
  id,
  heightVh = 135,
  children,
}: {
  id?: string;
  src?: string;
  frames?: { dir: string; count: number };
  heightVh?: number;
  children?: React.ReactNode;
}) {
  const sectionRef = useRef<HTMLElement>(null);
  const captionRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    gsap.registerPlugin(ScrollTrigger);
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      gsap.set(captionRef.current, { opacity: 1 });
      return;
    }

    const ctx = gsap.context(() => {
      gsap.fromTo(
        captionRef.current,
        { opacity: 0, scale: 0.72, rotationX: 22, y: 30 },
        {
          opacity: 1,
          scale: 1.06,
          rotationX: 0,
          y: 0,
          ease: "none",
          scrollTrigger: {
            trigger: sectionRef.current,
            start: "15% top",
            end: "80% bottom",
            scrub: true,
          },
        }
      );
    });

    return () => ctx.revert();
  }, []);

  return (
    <section
      ref={sectionRef}
      id={id}
      className="relative z-10 h-[85svh] bg-transparent lg:h-[130svh]"
      style={heightVh !== 135 ? { height: `${heightVh}svh` } : undefined}
    >
      <div className="sticky top-0 flex h-[100svh] w-full items-center justify-center overflow-hidden [perspective:1400px]">
        <div
          ref={captionRef}
          className="flex flex-col items-center justify-center px-6 opacity-0 [transform-style:preserve-3d]"
        >
          {children}
        </div>
      </div>
    </section>
  );
}
