"use client";

import { useEffect, useRef, useState } from "react";
import Image from "next/image";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import type { CaseHighlight, CaseStep, CaseStudy, FrontendWork } from "@/content/site";
import LazyVideo from "./LazyVideo";

/**
 * 3D Orbital Live-Preview Work Deck (Desktop & Mobile).
 *
 * - Every work slab embeds its real live preview thumbnail (looping `.mp4` preview or
 *   crisp live capture) cleanly inside a dark beveled smoked-glass frame so the Dark
 *   Silicon prism chamber remains clearly visible around the deck.
 * - Scroll-driven 3D perspective arc choreography on BOTH Desktop (`rotateY` + `z` +
 *   alternating helical sweep) and Mobile (`rotateX` + subtle `rotateY` 3D depth-flip
 *   arc) replaces flat straight scrolling with smooth, physical 3D motion.
 * - Clicking/tapping any slab opens a rich dark-obsidian detail showcase with full
 *   live preview, step switcher / architecture breakdown (e.g., Kandy Cars CRM flow),
 *   tech stack, and direct CTAs (including STARZ Google Play App).
 */

interface WorkItem {
  id: string;
  name: string;
  kicker: string;
  summary: string;
  extra?: string;
  highlights?: CaseHighlight[];
  stack?: string[];
  links: { label: string; href: string }[];
  thumbPoster: string;
  thumbVideo?: string;
  steps?: CaseStep[];
  isPortraitVideo?: boolean;
}

export interface ReadoraSlide {
  name: string;
  summary: string;
  stack: readonly string[];
  video: string;
  repo: string;
}

function buildItems(
  cases: CaseStudy[],
  works: FrontendWork[],
  readora: ReadoraSlide
): WorkItem[] {
  return [
    ...cases.map((c) => ({
      id: c.id,
      name: c.name,
      kicker: c.kicker,
      summary: c.summary,
      extra: c.extra,
      highlights: c.highlights,
      stack: c.stack,
      links: c.links,
      thumbPoster: c.thumb,
      steps: c.steps,
    })),
    ...works.map((w) => ({
      id: w.id,
      name: w.name,
      kicker: w.kicker ?? "Frontend Showcase",
      summary: w.line,
      links: [{ label: "Visit live site", href: w.url }],
      thumbPoster: w.poster,
      thumbVideo: w.preview,
    })),
    {
      id: "readora",
      name: readora.name,
      kicker: "Mobile · Offline-first e-reader",
      summary: readora.summary,
      stack: [...readora.stack],
      links: [{ label: "Source on GitHub", href: readora.repo }],
      thumbPoster: "/media/readora-poster.jpg",
      thumbVideo: readora.video,
      isPortraitVideo: true,
    },
  ];
}

const pad = (n: number) => String(n).padStart(2, "0");

export default function ProjectDeck({
  cases,
  works,
  readora,
}: {
  cases: CaseStudy[];
  works: FrontendWork[];
  readora: ReadoraSlide;
}) {
  const items = buildItems(cases, works, readora);
  const n = items.length;
  const listRef = useRef<HTMLDivElement>(null);
  const [selectedIdx, setSelectedIdx] = useState<number | null>(null);
  const [stepIdx, setStepIdx] = useState(0);

  // 3D Perspective Orbital Arc Scroll Animation (tuned separately for Desktop & Mobile)
  useEffect(() => {
    gsap.registerPlugin(ScrollTrigger);
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const container = listRef.current;
    if (!container) return;

    const mm = gsap.matchMedia();

    // Desktop (`>= 768px`): Dramatic alternating 3D Z-corridor helical swing
    mm.add("(min-width: 768px)", () => {
      const cards = gsap.utils.toArray<HTMLElement>("[data-work-slab]", container);
      const triggers: ScrollTrigger[] = [];

      cards.forEach((card, i) => {
        const side = i % 2 === 0 ? -1 : 1;

        const enterTween = gsap.fromTo(
          card,
          {
            opacity: 0.14,
            scale: 0.8,
            x: side * 88,
            y: 52,
            z: -260,
            rotateY: -side * 24,
            rotateX: 11,
          },
          {
            opacity: 1,
            scale: 1.02,
            x: 0,
            y: 0,
            z: 0,
            rotateY: 0,
            rotateX: 0,
            ease: "none",
            scrollTrigger: {
              trigger: card,
              start: "top 95%",
              end: "center 52%",
              scrub: 0.55,
            },
          }
        );
        if (enterTween.scrollTrigger) triggers.push(enterTween.scrollTrigger);

        const exitTween = gsap.fromTo(
          card,
          {
            opacity: 1,
            scale: 1.02,
            x: 0,
            y: 0,
            z: 0,
            rotateY: 0,
            rotateX: 0,
          },
          {
            opacity: 0.14,
            scale: 0.84,
            x: -side * 58,
            y: -36,
            z: -210,
            rotateY: side * 18,
            rotateX: -10,
            ease: "none",
            immediateRender: false,
            scrollTrigger: {
              trigger: card,
              start: "center 44%",
              end: "bottom 2%",
              scrub: 0.55,
            },
          }
        );
        if (exitTween.scrollTrigger) triggers.push(exitTween.scrollTrigger);
      });

      return () => triggers.forEach((st) => st.kill());
    });

    // Mobile (`< 768px`): Smooth 3D perspective pitch-in & depth-fold deck (0px overflow)
    mm.add("(max-width: 767px)", () => {
      const cards = gsap.utils.toArray<HTMLElement>("[data-work-slab]", container);
      const triggers: ScrollTrigger[] = [];

      cards.forEach((card, i) => {
        const side = i % 2 === 0 ? -1 : 1;

        const enterTween = gsap.fromTo(
          card,
          {
            opacity: 0.18,
            scale: 0.85,
            y: 44,
            rotateX: 20,
            rotateY: side * 7,
          },
          {
            opacity: 1,
            scale: 1,
            y: 0,
            rotateX: 0,
            rotateY: 0,
            ease: "none",
            scrollTrigger: {
              trigger: card,
              start: "top 96%",
              end: "center 52%",
              scrub: 0.5,
            },
          }
        );
        if (enterTween.scrollTrigger) triggers.push(enterTween.scrollTrigger);

        const exitTween = gsap.fromTo(
          card,
          {
            opacity: 1,
            scale: 1,
            y: 0,
            rotateX: 0,
            rotateY: 0,
          },
          {
            opacity: 0.2,
            scale: 0.88,
            y: -26,
            rotateX: -15,
            rotateY: -side * 5,
            ease: "none",
            immediateRender: false,
            scrollTrigger: {
              trigger: card,
              start: "center 42%",
              end: "bottom 4%",
              scrub: 0.5,
            },
          }
        );
        if (exitTween.scrollTrigger) triggers.push(exitTween.scrollTrigger);
      });

      return () => triggers.forEach((st) => st.kill());
    });

    return () => mm.revert();
  }, [n]);

  // Reset step index when switching selected project & close on Escape
  useEffect(() => {
    setStepIdx(0);
    if (selectedIdx === null) return;
    const html = document.documentElement;
    const prevOverflow = html.style.overflow;
    html.style.overflow = "hidden";

    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") setSelectedIdx(null);
    };
    window.addEventListener("keydown", onKey);
    return () => {
      window.removeEventListener("keydown", onKey);
      html.style.overflow = prevOverflow;
    };
  }, [selectedIdx]);

  // Subtle interactive 3D pointer tilt on individual desktop slab hover
  const handleCardMove = (e: React.PointerEvent<HTMLButtonElement>) => {
    if (e.pointerType !== "mouse") return;
    const inner = e.currentTarget.querySelector<HTMLElement>("[data-slab-tilt]");
    if (!inner) return;
    const rect = e.currentTarget.getBoundingClientRect();
    const nx = ((e.clientX - rect.left) / rect.width - 0.5) * 2;
    const ny = ((e.clientY - rect.top) / rect.height - 0.5) * 2;
    inner.style.transform = `rotateY(${(nx * 6).toFixed(2)}deg) rotateX(${(-ny * 5).toFixed(2)}deg)`;
  };

  const handleCardLeave = (e: React.PointerEvent<HTMLButtonElement>) => {
    const inner = e.currentTarget.querySelector<HTMLElement>("[data-slab-tilt]");
    if (inner) inner.style.transform = "rotateY(0deg) rotateX(0deg)";
  };

  const selected = selectedIdx !== null ? items[selectedIdx] : null;
  const activeCaseStep = selected?.steps?.[stepIdx] ?? selected?.steps?.[0] ?? null;

  return (
    <section
      id="work"
      aria-label="Selected work"
      className="relative z-10 overflow-x-clip px-4 py-[14svh] sm:px-10 lg:px-[9vw]"
    >
      {/* Quiet floating section intro */}
      <div className="mx-auto mb-[13svh] flex max-w-5xl flex-col items-center text-center">
        <p className="font-tech text-[10px] tracking-[0.34em] text-amber uppercase [text-shadow:0_2px_14px_rgba(5,4,10,0.9)] sm:text-[11px]">
          Selected Work · {pad(n)}
        </p>
        <p className="font-tech mt-2.5 text-[11px] tracking-[0.22em] text-paper/65 uppercase [text-shadow:0_2px_14px_rgba(5,4,10,0.9)]">
          Tap any work to inspect
        </p>
      </div>

      {/* 3D Perspective Orbital Corridor of Live-Preview Glass Slabs */}
      <div
        ref={listRef}
        className="mx-auto flex max-w-6xl flex-col gap-[20svh] [perspective:1100px] sm:gap-[26svh] md:[perspective:1650px]"
      >
        {items.map((item, i) => {
          const alignClass =
            i % 2 === 0 ? "md:self-start md:ml-[1vw]" : "md:self-end md:mr-[1vw]";

          return (
            <button
              key={item.id}
              type="button"
              data-work-slab
              onClick={() => setSelectedIdx(i)}
              onPointerMove={handleCardMove}
              onPointerLeave={handleCardLeave}
              className={`group relative w-full max-w-[580px] cursor-pointer self-center text-left will-change-transform [transform-style:preserve-3d] ${alignClass}`}
            >
              <div
                data-slab-tilt
                className="work-slab relative aspect-[16/10] w-full overflow-hidden rounded-2xl transition-[transform,border-color,box-shadow] duration-300 ease-out"
              >
                {/* Live Visual Preview Thumbnail (Looping MP4 or Live Capture) */}
                {item.thumbVideo ? (
                  <LazyVideo
                    src={item.thumbVideo}
                    poster={item.thumbPoster}
                    className={`h-full w-full transition-transform duration-700 ease-out group-hover:scale-[1.04] ${
                      item.isPortraitVideo
                        ? "object-contain bg-[#070511] py-2"
                        : "object-cover object-top"
                    }`}
                  />
                ) : (
                  <Image
                    src={item.thumbPoster}
                    alt={`${item.name} live preview`}
                    fill
                    sizes="(min-width: 768px) 580px, 92vw"
                    className="object-cover object-top transition-transform duration-700 ease-out group-hover:scale-[1.04]"
                  />
                )}

                {/* Cinematic Bottom-Heavy Obsidian Scrim so Preview Shines & Type Pops */}
                <div
                  className="pointer-events-none absolute inset-0 bg-[linear-gradient(to_top,rgba(5,4,10,0.96)_0%,rgba(5,4,10,0.68)_36%,rgba(5,4,10,0.16)_72%,rgba(5,4,10,0.34)_100%)]"
                  aria-hidden
                />

                {/* Top Floating Glass Badges (Index + Discipline) */}
                <div className="absolute inset-x-4 top-3.5 flex items-center justify-between gap-2 sm:inset-x-5 sm:top-4">
                  <span className="font-tech rounded-full border border-amber/35 bg-ink/70 px-2.5 py-0.5 text-[10px] font-semibold tracking-[0.22em] text-amber backdrop-blur-md">
                    {pad(i + 1)} / {pad(n)}
                  </span>
                  <span className="font-tech max-w-[68%] truncate rounded-full border border-purple/35 bg-ink/70 px-2.5 py-0.5 text-[10px] tracking-[0.18em] text-paper/85 uppercase backdrop-blur-md">
                    {item.kicker}
                  </span>
                </div>

                {/* Bottom Overlay Title + Action Cue */}
                <div className="absolute inset-x-4 bottom-4 flex items-end justify-between gap-3 sm:inset-x-6 sm:bottom-5">
                  <div className="min-w-0">
                    <h3 className="display truncate text-[clamp(1.25rem,3vw,2rem)] tracking-[-0.01em] text-paper transition-colors duration-300 group-hover:text-amber">
                      {item.name}
                    </h3>
                  </div>

                  <span className="font-tech shrink-0 rounded-full border border-white/20 bg-ink/65 px-3 py-1 text-[10px] font-semibold tracking-[0.2em] text-paper/90 uppercase backdrop-blur-md transition-all duration-300 group-hover:border-amber group-hover:bg-amber group-hover:text-ink">
                    Inspect →
                  </span>
                </div>
              </div>
            </button>
          );
        })}
      </div>

      {/* Focused Detail Showcase Modal (Scrollable cleanly on Mobile & Desktop) */}
      {selected && selectedIdx !== null && (
        <div
          className="fixed inset-0 z-[80] flex items-center justify-center bg-ink/82 p-4 backdrop-blur-md sm:p-6"
          onClick={() => setSelectedIdx(null)}
          role="dialog"
          aria-modal="true"
          aria-label={selected.name}
        >
          <div
            className="work-slab relative max-h-[90svh] w-full max-w-[740px] overflow-y-auto rounded-2xl border-amber/40 p-5 sm:p-8"
            onClick={(e) => e.stopPropagation()}
            data-lenis-prevent
          >
            {/* Header row */}
            <div className="flex items-start justify-between gap-4">
              <div className="min-w-0">
                <p className="font-tech text-[11px] font-semibold tracking-[0.26em] text-amber uppercase">
                  {pad(selectedIdx + 1)} / {pad(n)}
                </p>
                <p className="font-tech mt-0.5 text-[11px] tracking-[0.18em] text-purple uppercase">
                  {selected.kicker}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setSelectedIdx(null)}
                aria-label="Close project details"
                className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full border border-white/20 text-xs text-paper/80 transition-colors hover:border-amber hover:text-amber"
              >
                ✕
              </button>
            </div>

            {/* Live Preview Media inside Modal */}
            <div className="relative mt-4 overflow-hidden rounded-xl border border-white/15 bg-black">
              {selected.thumbVideo ? (
                <div className="relative aspect-[16/10] w-full">
                  <video
                    src={selected.thumbVideo}
                    poster={selected.thumbPoster}
                    autoPlay
                    muted
                    loop
                    playsInline
                    className={`h-full w-full ${
                      selected.isPortraitVideo ? "object-contain bg-[#070511]" : "object-cover object-top"
                    }`}
                  />
                </div>
              ) : activeCaseStep ? (
                <div className="relative aspect-[16/10] w-full bg-[#070511]">
                  <Image
                    src={activeCaseStep.image}
                    alt={activeCaseStep.alt}
                    fill
                    sizes="(min-width: 768px) 680px, 92vw"
                    className="object-contain"
                  />
                  {activeCaseStep.redactions?.map((r, idx) => (
                    <span
                      key={idx}
                      aria-label="Redacted customer details"
                      className="pointer-events-none absolute rounded border border-white/15 bg-neutral-950/90 backdrop-blur-md"
                      style={{ top: r.top, left: r.left, width: r.width, height: r.height }}
                    />
                  ))}
                </div>
              ) : (
                <div className="relative aspect-[16/10] w-full">
                  <Image
                    src={selected.thumbPoster}
                    alt={`${selected.name} preview`}
                    fill
                    sizes="(min-width: 768px) 680px, 92vw"
                    className="object-cover object-top"
                  />
                </div>
              )}
            </div>

            {/* Optional Multi-Step Switcher for Case Studies */}
            {selected.steps && selected.steps.length > 1 && (
              <div className="mt-3 flex flex-wrap gap-1.5">
                {selected.steps.map((st, idx) => (
                  <button
                    key={st.title}
                    type="button"
                    onClick={() => setStepIdx(idx)}
                    className={`font-tech rounded-full px-3 py-1 text-[10px] tracking-[0.14em] uppercase transition-all ${
                      idx === stepIdx
                        ? "border border-amber bg-amber text-ink font-semibold"
                        : "border border-white/15 bg-ink/60 text-paper/75 hover:border-purple hover:text-paper"
                    }`}
                  >
                    0{idx + 1} · {st.title}
                  </button>
                ))}
              </div>
            )}

            {/* Title & Description */}
            <h3 className="display chrome-text mt-5 text-[clamp(1.55rem,4.5vw,2.45rem)] leading-[1.02]">
              {selected.name}
            </h3>

            <p className="mt-3 text-sm leading-relaxed text-paper/88 sm:text-[15px]">
              {activeCaseStep && stepIdx > 0 ? activeCaseStep.body : selected.summary}
            </p>
            {selected.extra && stepIdx === 0 && (
              <p className="mt-2 text-xs leading-relaxed text-muted sm:text-sm">
                {selected.extra}
              </p>
            )}

            {/* Structured Architecture Highlights (e.g., Kandy Cars CRM rules & flow) */}
            {selected.highlights && selected.highlights.length > 0 && (
              <div className="mt-5 grid gap-2.5 sm:grid-cols-2">
                {selected.highlights.map((h) => (
                  <div
                    key={h.label}
                    className="rounded-xl border border-purple/25 bg-ink/55 p-3.5"
                  >
                    <p className="font-tech text-[10px] font-semibold tracking-[0.2em] text-amber uppercase">
                      {h.label}
                    </p>
                    <p className="mt-1.5 text-xs leading-relaxed text-paper/80">{h.detail}</p>
                  </div>
                ))}
              </div>
            )}

            {/* Minimal inline stack */}
            {selected.stack && (
              <p className="font-tech mt-5 text-[11px] tracking-[0.18em] text-purple uppercase">
                {selected.stack.join("  ·  ")}
              </p>
            )}

            {/* Outlined Electric-Yellow Pill CTAs */}
            <div className="mt-6 flex flex-wrap gap-3">
              {selected.links.map((l) => (
                <a
                  key={l.href}
                  href={l.href}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="pill-cta"
                >
                  <span>{l.label}</span>
                  <span aria-hidden>↗</span>
                </a>
              ))}
            </div>
          </div>
        </div>
      )}
    </section>
  );
}
