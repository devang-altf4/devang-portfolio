"use client";

import { useEffect, useState } from "react";
import { copy } from "@/content/site";
import { isPageReady, markPageReady } from "./ready";

export default function Loader() {
  const [visible, setVisible] = useState(false);
  const [leaving, setLeaving] = useState(false);

  useEffect(() => {
    if (isPageReady()) return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches || (location.hash && location.hash !== "#top")) {
      markPageReady();
      return;
    }

    const show = window.setTimeout(() => setVisible(true), 0);
    const ignite = window.setTimeout(() => {
      setLeaving(true);
      markPageReady();
    }, 540);
    const hide = window.setTimeout(() => setVisible(false), 780);
    return () => [show, ignite, hide].forEach(window.clearTimeout);
  }, []);

  if (!visible) return null;
  return (
    <div className={`source-loader${leaving ? " is-leaving" : ""}`} role="status">
      <span className="eyebrow">{copy.hero.loading}</span>
      <i aria-hidden="true" />
    </div>
  );
}
