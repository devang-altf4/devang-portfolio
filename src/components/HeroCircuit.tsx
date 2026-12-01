"use client";

import { useEffect, useRef } from "react";
import { copy } from "@/content/site";
import { pageReady } from "./ready";

const traces = [
  "M0 122 H155 L189 156 H621 L676 211 H751 L851 311 V376",
  "M0 207 H325 L371 253 H602 L663 314 H760 L819 373",
  "M0 349 H135 L172 312 H498 L571 385 H699 L755 441 H820",
  "M0 518 H115 L177 456 H453 L509 512 H690 L765 437 H838",
  "M0 629 H330 L386 573 H589 L640 522 H742 L810 454",
  "M0 678 H490 L531 637 H651 L711 577 H784 L860 501 V443",
  "M442 0 V111 L490 159 H689 L751 221 H802 L869 288 V397",
  "M655 0 V90 L712 147 H785 L848 210 V286 L890 328 V424",
  "M827 0 V75 L865 113 V187 L918 240 V358 L889 387 V442",
  "M1072 0 V89 L1013 148 V213 L966 260 V342 L908 400",
  "M1200 146 H1143 L1081 208 H1046 L998 256 V320 L931 387",
  "M1200 242 H1157 L1128 271 H1079 L1025 325 H986 L918 393",
  "M1200 367 H1126 L1086 407 H963 L932 438 H889",
  "M1200 474 H1088 L1055 441 H982 L950 473 H887",
  "M1200 585 H1135 L1091 541 H1008 L960 493 H912",
  "M1200 655 H1104 L1042 593 H983 L924 534 V475",
  "M1046 700 V654 L984 592 H938 L908 562 V469",
  "M667 700 V661 L699 629 H748 L797 580 H845 L881 544 V490",
];

const pads = [
  [155, 122], [371, 253], [172, 312], [453, 456], [386, 573], [651, 637], [442, 111],
  [712, 147], [865, 113], [966, 260], [1046, 208], [1079, 271], [1086, 407],
  [1055, 441], [1091, 541], [1042, 593], [984, 592], [699, 629],
];

const chips = [
  { x: 589, y: 206, size: 29 }, { x: 1047, y: 314, size: 27 },
  { x: 697, y: 529, size: 33 }, { x: 1064, y: 611, size: 21 },
  { x: 533, y: 321, size: 19 }, { x: 969, y: 138, size: 21 },
];

let hasBooted = false;

export default function HeroCircuit() {
  const svg = useRef<SVGSVGElement>(null);

  useEffect(() => {
    const board = svg.current;
    const hero = board?.closest(".hero");
    if (!board || !hero || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;

    const pulsePaths = Array.from(board.querySelectorAll<SVGGElement>("[data-pulse-trace]"));
    const motion = pulsePaths.map((group) => {
      const strokes = Array.from(group.querySelectorAll("path"));
      const length = strokes[0].getTotalLength();
      const samples = Array.from({ length: 33 }, (_, i) => strokes[0].getPointAtLength(length * i / 32));
      return { group, strokes, length, samples, start: -Infinity, duration: 860, boost: 1 };
    });
    const terminal = hero.querySelector<HTMLElement>("[data-source-terminal]");
    const fine = window.matchMedia("(hover: hover) and (pointer: fine)");
    let live = true;
    let visible = true;
    let frame = 0;
    let bootTime = -Infinity;
    let idleTime = Infinity;
    let nextTrace = 0;
    let hoverTrace = -1;
    let lastFire = 0;
    let terminalTime = -1;
    let terminalText = "";

    function fire(index: number, now: number, duration: number, boost = 1) {
      Object.assign(motion[index], { start: now, duration, boost });
    }

    function render(now: number) {
      frame = 0;
      if (!live || !visible || document.hidden) return;
      if (now >= idleTime) {
        const index = nextTrace++ * 7 % motion.length;
        fire(index, now, 1000 + index * 13);
        idleTime = now + 1550 + index * 29;
      }
      for (const { group, strokes, start, length, duration, boost } of motion) {
        const progress = (now - start) / duration;
        if (progress < 0 || progress >= 1) {
          if (group.style.opacity !== "0") group.style.opacity = "0";
          continue;
        }
        // Nested dashes make the tail dimmer than its leading edge.
        const head = progress * (length + 50);
        group.style.opacity = String(Math.min(1, boost * (1 - Math.max(0, progress - 0.84) * 4)));
        strokes.forEach((stroke, index) => {
          const dash = [115, 68, 32, 7][index];
          stroke.style.strokeDasharray = `${dash} ${length + 120}`;
          stroke.style.strokeDashoffset = String(dash - head);
        });
      }
      if (terminal && terminalTime >= 0) {
        const elapsed = Math.max(0, now - terminalTime) % 7800;
        const index = Math.min(2, Math.floor(elapsed / 2500));
        const line = copy.hero.terminal[index];
        const next = line.slice(0, Math.floor((elapsed - index * 2500) / 39));
        if (terminalText !== next) {
          terminalText = next;
          terminal.textContent = next;
        }
      }
      frame = requestAnimationFrame(render);
    }

    function wake() {
      if (frame || !visible || document.hidden) return;
      frame = requestAnimationFrame(render);
    }

    function highlight(index: number) {
      if (index === hoverTrace) return;
      if (hoverTrace >= 0) board!.querySelectorAll(".hero-copper")[hoverTrace].classList.remove("is-near");
      if (index >= 0) board!.querySelectorAll(".hero-copper")[index].classList.add("is-near");
      hoverTrace = index;
    }

    function onMove(event: Event) {
      const pointer = event as PointerEvent;
      const now = performance.now();
      if (!fine.matches || pointer.pointerType === "touch" || now < bootTime + 1200) return;
      const matrix = board!.getScreenCTM();
      if (!matrix) return;
      const point = new DOMPoint(pointer.clientX, pointer.clientY).matrixTransform(matrix.inverse());

      let closest = -1;
      let distance = 65;
      motion.forEach(({ samples }, index) => {
        for (const sample of samples) {
          const gap = Math.hypot(sample.x - point.x, sample.y - point.y);
          if (gap < distance) {
            distance = gap;
            closest = index;
          }
        }
      });
      highlight(closest);
      if (closest >= 0 && now - lastFire > 280 && now - motion[closest].start > 720) {
        fire(closest, now, 840, 1.2);
        lastFire = now;
      }
    }

    const leave = () => highlight(-1);
    const observer = new IntersectionObserver(([entry]) => {
      visible = entry.isIntersecting;
      if (entry.intersectionRatio >= 0.5 && terminalTime >= 0 && (!location.hash || location.hash === "#top")) powerOn();
      wake();
    }, { threshold: [0, 0.5] });
    observer.observe(hero);
    hero.addEventListener("pointermove", onMove);
    hero.addEventListener("pointerleave", leave);
    document.addEventListener("visibilitychange", wake);

    function powerOn() {
      if (hasBooted) return;
      hasBooted = true;
      bootTime = performance.now();
      idleTime = bootTime + 2650;
      hero!.classList.add("is-powering");
      motion.forEach((_, index) => fire(index, bootTime + (index * 37 % 250), 740 + (index * 53 % 220)));
    }

    function start() {
      if (!live || terminalTime >= 0) return;
      terminalTime = performance.now();
      idleTime = terminalTime + 2650;
      if (visible && hero!.getBoundingClientRect().bottom > innerHeight / 2 && (!location.hash || location.hash === "#top")) powerOn();
      wake();
    }

    const timeout = window.setTimeout(start, 1250);
    void pageReady.then(start);

    return () => {
      live = false;
      cancelAnimationFrame(frame);
      clearTimeout(timeout);
      observer.disconnect();
      hero.removeEventListener("pointermove", onMove);
      hero.removeEventListener("pointerleave", leave);
      document.removeEventListener("visibilitychange", wake);
      hero.classList.remove("is-powering");
      leave();
    };
  }, []);

  return (
    <div className="hero-circuit" aria-hidden="true">
      <svg ref={svg} viewBox="0 0 1200 700" preserveAspectRatio="none">
        <g fill="none">
          {traces.map((trace) => <path className="hero-copper" d={trace} key={trace} />)}
          {pads.map(([x, y]) => (
            <g key={x} className="hero-pad"><circle cx={x} cy={y} r="5" /><circle cx={x} cy={y} r="2" /></g>
          ))}
          {chips.map(({ x, y, size }) => (
            <g className="hero-chip" transform={`translate(${x} ${y})`} key={x}>
              <rect x={-size / 2} y={-size / 2} width={size} height={size} rx="2" />
              <rect x={-size / 3} y={-size / 3} width={size * 2 / 3} height={size * 2 / 3} rx="1" />
              {[-0.27, 0, 0.27].map((pin) => (
                <path key={pin} d={`M${pin * size} ${-size * 0.5}v-7m0 ${size + 7}v7M${-size * 0.5} ${pin * size}h-7m${size + 7} 0h7`} />
              ))}
            </g>
          ))}
          {traces.map((trace) => (
            <g data-pulse-trace className="hero-pulse" key={trace}>
              {[0, 1, 2, 3].map((layer) => <path d={trace} key={layer} />)}
            </g>
          ))}
        </g>
      </svg>
    </div>
  );
}
