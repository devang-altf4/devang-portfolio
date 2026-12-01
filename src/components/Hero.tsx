import type { CSSProperties } from "react";
import { anchors, copy, media, profile } from "@/content/site";
import HeroCircuit from "./HeroCircuit";

/**
 * The source, set as a poster: the name runs huge behind Devang — first name
 * in League Spartan, surname in the serif italic accent — the portrait stands
 * in front of it, and the copy, actions and three résumé numbers sit at the
 * foot. HeroCircuit powers it on: current through the traces, then the name's
 * letters switch on in order (each letter carries its index in --letter).
 */
export default function Hero() {
  const [first, last] = copy.hero.heading.split(" ");
  let letter = 0;
  const letters = (word: string) =>
    [...word].map((character) => (
      <span key={letter} style={{ "--letter": letter++ } as CSSProperties}>{character}</span>
    ));

  return (
    <section id="top" className="hero" aria-labelledby="hero-title" data-current-cursor data-turn>
      <HeroCircuit />
      <h1 id="hero-title" className="hero-poster" aria-label={copy.hero.heading}>
        <span className="hero-word display hero-first" aria-hidden="true">{letters(first)}</span>
        <span className="hero-word accent hero-last" aria-hidden="true">{letters(last)}</span>
      </h1>
      <div className="hero-visual" aria-hidden="true">
        <div className="source-halo" />
        <picture className="source-portrait">
          <source srcSet={media.portrait.webp} type="image/webp" />
          <img src={media.portrait.png} alt="" fetchPriority="high" />
        </picture>
      </div>
      <div className="shell hero-shell">
        <div className="hero-content">
          <p className="eyebrow hero-status"><i className="status-dot" aria-hidden="true" />{copy.hero.status}</p>
          <p className="hero-lead">{copy.hero.lead}</p>
          <div className="hero-actions">
            <a className="button button-volt" href={profile.whatsapp} target="_blank" rel="noreferrer">{copy.hero.action}</a>
            <a className="button" href={profile.resume} target="_blank" rel="noreferrer">{copy.nav.resume}</a>
          </div>
        </div>
        <dl className="hero-proof" aria-label={copy.hero.proofLabel}>
          {copy.hero.proof.map((item) => (
            <div key={item.label}>
              <dt className="display">{item.value}</dt>
              <dd>{item.label}</dd>
            </div>
          ))}
        </dl>
        <div className="hero-footer">
          <div className="source-terminal eyebrow">
            <span className="sr-only">{copy.hero.terminal.at(-1)}</span>
            <span data-source-terminal aria-hidden="true">{copy.hero.terminal[0]}</span>
            <i aria-hidden="true" />
          </div>
          <a className="hero-scroll eyebrow" href={anchors.pipeline}>{copy.hero.scroll}</a>
        </div>
      </div>
    </section>
  );
}
