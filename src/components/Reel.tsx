"use client";

import { useEffect, useRef, useState } from "react";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { copy } from "@/content/site";

/**
 * "How I build" — a short film played by the scroll, in the motion language of
 * Devang's Axtrait reels: kinetic captions that rise word by word with one
 * accent word, interface mockups that build themselves, a stacking list.
 *
 *   1. Got an idea?          a bulb draws and lights
 *   2. A rough wireframe →   a phone fills with skeleton blocks, then the real
 *      every screen designed STARZ screen wipes in and two more screens fan out
 *   3. Wired up end to end   App → API → AI agent → Database, current runs through
 *   4. Idea. Design. Build. Ship.   stacked on a lit rail
 *   5. Here's what I've shipped     hands off to the pipeline
 *
 * One pinned, scrubbed timeline. Scene 1 is fully drawn at progress 0, so the
 * section never arrives blank; under reduced motion everything sits static.
 */

type Word = { text: string; accent: boolean };

/** Splits "Got an *idea?*" into words, marking the accented ones. */
function words(text: string): Word[] {
  return text.split(/(\*[^*]+\*)/).flatMap((part) => {
    const accent = part.startsWith("*") && part.endsWith("*");
    return (accent ? part.slice(1, -1) : part).split(" ").filter(Boolean).map((word) => ({ text: word, accent }));
  });
}

function Caption({ id, text }: { id: string; text: string }) {
  return (
    <p className="reel-caption display" data-caption={id}>
      {words(text).map((word, index) => (
        <span className="reel-w" key={index}>
          <span className={word.accent ? "accent" : undefined}>{word.text}</span>
        </span>
      ))}
    </p>
  );
}

export default function Reel() {
  const section = useRef<HTMLElement>(null);
  const [still, setStill] = useState(false);

  useEffect(() => {
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      setStill(true);
      return;
    }
    gsap.registerPlugin(ScrollTrigger);
    const root = section.current!;
    const q = gsap.utils.selector(root);
    const cap = (id: string) => q(`[data-caption="${id}"] .reel-w > span`);

    const ctx = gsap.context(() => {
      const tl = gsap.timeline({
        defaults: { ease: "power3.out", duration: 0.4 },
        scrollTrigger: {
          trigger: root,
          start: "top top",
          end: "+=420%",
          pin: q(".reel-stage")[0],
          scrub: 0.7,
          // Pinned above the pipeline: measure first so its offsets are right.
          refreshPriority: 1,
        },
      });

      // 1 · the idea lights (caption and outline are already on screen)
      tl.to(q(".reel-bulb-glow"), { opacity: 1, scale: 1, duration: 0.8 }, 0)
        .to(q(".reel-bulb path:not(.reel-bulb-fill)"), { stroke: "#facc15", duration: 0.6 }, 0.1)
        .to(q(".reel-bulb-fill"), { opacity: 1, duration: 0.6 }, 0.2)
        .to(q(".reel-ray"), { strokeDashoffset: 0, stagger: 0.04, duration: 0.4 }, 0.3)
        .to(cap("idea"), { yPercent: -140, stagger: 0.04, ease: "power2.in", duration: 0.3 }, 1.15)
        .to(q(".reel-bulb"), { opacity: 0, scale: 0.86, ease: "power2.in", duration: 0.35 }, 1.15);

      // 2 · wireframe → fully designed
      tl.set(q(".reel-devices"), { autoAlpha: 1 }, 1.5)
        .fromTo(q(".reel-phone"), { scale: 0.88, opacity: 0 }, { scale: 1, opacity: 1, duration: 0.45 }, 1.5)
        .fromTo(q(".reel-sk"), { scaleX: 0 }, { scaleX: 1, stagger: 0.07, duration: 0.35 }, 1.65)
        .fromTo(cap("wireframe"), { yPercent: 140 }, { yPercent: 0, stagger: 0.05 }, 1.6)
        .to(cap("wireframe"), { yPercent: -140, stagger: 0.04, ease: "power2.in", duration: 0.3 }, 2.6)
        .fromTo(q(".reel-screen"), { clipPath: "inset(0% 0% 100% 0%)" }, { clipPath: "inset(0% 0% 0% 0%)", ease: "power2.inOut", duration: 0.6 }, 2.6)
        .fromTo(cap("designed"), { yPercent: 140 }, { yPercent: 0, stagger: 0.05 }, 2.95)
        .fromTo(q(".reel-browser"), { xPercent: 0, rotate: 0, opacity: 0 }, { xPercent: -62, rotate: -7, opacity: 1, duration: 0.6 }, 3.05)
        .fromTo(q(".reel-dash"), { xPercent: 0, rotate: 0, opacity: 0 }, { xPercent: 62, rotate: 7, opacity: 1, duration: 0.6 }, 3.15)
        .to(cap("designed"), { yPercent: -140, stagger: 0.04, ease: "power2.in", duration: 0.3 }, 4.2)
        .to(q(".reel-devices"), { autoAlpha: 0, scale: 0.94, ease: "power2.in", duration: 0.35 }, 4.2);

      // 3 · wired up, end to end
      tl.set(q(".reel-nodes"), { autoAlpha: 1 }, 4.6)
        .fromTo(q(".reel-node"), { scale: 0.6, opacity: 0 }, { scale: 1, opacity: 1, stagger: 0.09, ease: "back.out(2)", duration: 0.35 }, 4.6)
        .fromTo(cap("wired"), { yPercent: 140 }, { yPercent: 0, stagger: 0.05 }, 4.7)
        .fromTo(q(".reel-link"), { "--p": 0 }, { "--p": 1, stagger: 0.25, ease: "none", duration: 0.25 }, 5.05)
        .fromTo(q(".reel-spark"), { "--t": 0, opacity: 0 }, { "--t": 1, opacity: 1, ease: "none", duration: 0.85 }, 5.05)
        .to(q(".reel-node"), { borderColor: "#facc15", boxShadow: "0 0 26px #facc1555", stagger: 0.25, duration: 0.2 }, 5.1)
        .to(cap("wired"), { yPercent: -140, stagger: 0.04, ease: "power2.in", duration: 0.3 }, 6.3)
        .to(q(".reel-nodes"), { autoAlpha: 0, y: -30, ease: "power2.in", duration: 0.35 }, 6.3);

      // 4 · idea. design. build. ship.
      tl.set(q(".reel-steps"), { autoAlpha: 1 }, 6.7)
        .fromTo(q(".reel-rail"), { scaleY: 0 }, { scaleY: 1, ease: "none", duration: 1.6 }, 6.7);
      q(".reel-step").forEach((step, index) => {
        const at = 6.75 + index * 0.4;
        tl.fromTo(step.querySelector(".reel-step-word"), { yPercent: 140 }, { yPercent: 0, duration: 0.35 }, at)
          .fromTo(step.querySelector(".reel-dot"), { scale: 0 }, { scale: 1, ease: "back.out(3)", duration: 0.25 }, at);
      });
      tl.to(q(".reel-steps"), { autoAlpha: 0, y: -40, ease: "power2.in", duration: 0.35 }, 8.7);

      // 5 · hand off to the pipeline
      tl.fromTo(cap("handoff"), { yPercent: 140 }, { yPercent: 0, stagger: 0.06, duration: 0.45 }, 9.1)
        .to({}, { duration: 0.5 }, 9.6);
    }, root);

    return () => ctx.revert();
  }, []);

  return (
    <section ref={section} id="reel" className={`reel${still ? " is-still" : ""}`} aria-label={copy.reel.label}>
      <div className="reel-stage">
        {/* The layer the corner turns rotate (the pinned stage itself must not). */}
        <div className="reel-turn" data-turn>
        <p className="eyebrow reel-label"><i className="status-dot" aria-hidden="true" />{copy.reel.label}</p>

        <div className="reel-captions">
          <Caption id="idea" text={copy.reel.idea} />
          <Caption id="wireframe" text={copy.reel.wireframe} />
          <Caption id="designed" text={copy.reel.designed} />
          <Caption id="wired" text={copy.reel.wired} />
        </div>
        <div className="reel-handoff">
          <Caption id="handoff" text={copy.reel.handoff} />
        </div>

        {/* 1 · the bulb */}
        <div className="reel-scene reel-bulb" aria-hidden="true">
          <i className="reel-bulb-glow" />
          <svg viewBox="0 0 120 160" fill="none">
            {Array.from({ length: 7 }, (_, index) => (
              <g key={index} transform={`rotate(${-72 + index * 24} 60 62)`}>
                <line className="reel-ray" x1="60" y1="16" x2="60" y2="2" />
              </g>
            ))}
            <path className="reel-bulb-fill" d="M60 22a38 38 0 0 0-22 69c5 4 8 10 8 16v5h28v-5c0-6 3-12 8-16a38 38 0 0 0-22-69Z" />
            <path d="M60 22a38 38 0 0 0-22 69c5 4 8 10 8 16v5h28v-5c0-6 3-12 8-16a38 38 0 0 0-22-69Z" />
            <path d="M48 121h24M50 131h20M54 141h12" />
          </svg>
        </div>

        {/* 2 · wireframe to designed screens */}
        <div className="reel-scene reel-devices" aria-hidden="true">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <figure className="reel-card reel-browser"><span className="reel-card-bar"><i /><i /><i /></span><img src="/media/pipeline/frontend.webp" alt="" loading="lazy" /></figure>
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <figure className="reel-card reel-dash"><span className="reel-card-bar"><i /><i /><i /></span><img src="/media/pipeline/ai.webp" alt="" loading="lazy" /></figure>
          <div className="reel-phone">
            <div className="reel-skeleton">
              <i className="reel-sk reel-sk-bar" />
              <i className="reel-sk reel-sk-hero" />
              <i className="reel-sk" />
              <i className="reel-sk reel-sk-short" />
              <i className="reel-sk" />
              <i className="reel-sk reel-sk-short" />
              <i className="reel-sk reel-sk-cta" />
            </div>
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img className="reel-screen" src="/media/reel/phone.webp" alt="" loading="lazy" />
          </div>
        </div>

        {/* 3 · end to end */}
        <div className="reel-scene reel-nodes" aria-hidden="true">
          <div className="reel-track">
            {copy.reel.nodes.map((node, index) => (
              <div className="reel-node-wrap" key={node}>
                {index > 0 && <i className="reel-link" />}
                <span className="reel-node eyebrow">{node}</span>
              </div>
            ))}
            <i className="reel-spark" />
          </div>
        </div>

        {/* 4 · the build, step by step */}
        <div className="reel-scene reel-steps">
          <div className="reel-steps-inner">
          <i className="reel-rail" aria-hidden="true" />
          <ol>
          {copy.reel.steps.map((step, index) => (
            <li className="reel-step" key={step}>
              <i className="reel-dot" aria-hidden="true" />
              <span className="reel-step-mask">
                <span className={`reel-step-word display${index === copy.reel.steps.length - 1 ? " accent" : ""}`}>{step}</span>
              </span>
            </li>
          ))}
          </ol>
          </div>
        </div>
        </div>
      </div>
    </section>
  );
}
