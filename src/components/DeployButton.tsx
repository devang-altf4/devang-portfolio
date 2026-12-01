"use client";

import { useEffect, useRef, useState, type CSSProperties } from "react";
import { copy } from "@/content/site";

const duration = 900;
const particles = Array.from({ length: 24 }, (_, i) => ({
  angle: i * 47 % 360,
  radius: 91 + i * 19 % 61,
  delay: i * 11 % 84,
}));

export default function DeployButton() {
  const [state, setState] = useState<"idle" | "holding" | "complete">("idle");
  const timer = useRef(0);
  const tap = useRef(false);
  const complete = useRef(false);

  useEffect(() => () => window.clearTimeout(timer.current), []);

  function start() {
    if (timer.current || complete.current) return;
    setState("holding");
    timer.current = window.setTimeout(() => {
      timer.current = 0;
      complete.current = true;
      setState("complete");
    }, duration);
  }

  function cancel() {
    if (complete.current) return;
    window.clearTimeout(timer.current);
    timer.current = 0;
    setState("idle");
  }

  return (
    <div className="deployment" data-state={state}>
      <div className="deploy-control">
        <button
          className="deploy-button" type="button" aria-describedby="deploy-instruction" aria-disabled={state === "complete"}
          onPointerDown={(event) => {
            if (event.button !== 0 || complete.current) return;
            tap.current = event.pointerType === "touch";
            event.currentTarget.setPointerCapture(event.pointerId);
            start();
          }}
          onPointerUp={() => { if (!tap.current) cancel(); }}
          onPointerCancel={cancel}
          onLostPointerCapture={() => { if (!tap.current) cancel(); }}
          onPointerMove={(event) => {
            if (tap.current || !timer.current) return;
            const bounds = event.currentTarget.getBoundingClientRect();
            if (Math.hypot(event.clientX - bounds.left - bounds.width / 2, event.clientY - bounds.top - bounds.height / 2) > bounds.width / 2 + 8) cancel();
          }}
          onKeyDown={(event) => {
            if (event.key !== " " && event.key !== "Enter") return;
            event.preventDefault();
            start();
          }}
          onKeyUp={(event) => {
            if (event.key !== " " && event.key !== "Enter") return;
            event.preventDefault();
            cancel();
          }}
          onClick={(event) => { if (event.detail === 0) start(); }}
          onBlur={cancel}
        >
          <svg viewBox="0 0 124 124" aria-hidden="true">
            <circle cx="62" cy="62" r="58" />
            <circle className="deploy-ring" cx="62" cy="62" r="58" pathLength="1" />
          </svg>
          <span>{copy.contact.deploy}</span>
        </button>
        <div className="deploy-particles" aria-hidden="true">
          {particles.map(({ angle, radius, delay }) => (
            <i key={angle} style={{ "--angle": `${angle}deg`, "--radius": `${radius}px`, "--delay": `${delay}ms` } as CSSProperties} />
          ))}
        </div>
      </div>
      <p id="deploy-instruction" className="deploy-instruction eyebrow" role="status">
        {state === "complete" ? copy.contact.deployed : <><span className="deploy-hold">{copy.contact.hold}</span><span className="deploy-tap">{copy.contact.touch}</span></>}
      </p>
    </div>
  );
}
