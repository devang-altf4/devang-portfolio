import type { CSSProperties, ReactNode } from "react";
import Nav from "@/components/Nav";
import Walk from "@/components/Walk";
import { Act, Hanko, Icon, Ref, Sheet, Stack, Turns } from "@/components/paper";
import { above, calling, career, hero, kandy, letter, reader, REST, sites, starz, type Stop } from "@/content/walk";
import { profile } from "@/content/site";

/** One chapter of the walk. In the forest it is only scroll distance; without it, it is an ordinary section with a picture behind. */
const Chapter = ({ id, n, length, still, children }: { id: string; n: number; length: number; still: string; children: ReactNode }) => (
  <section id={id} className={`ch ch-${id}`} data-ch={n} data-rest={REST[id as Stop]} style={{ "--len": length, "--wide": `url(/stills/${still}.webp)`, "--tall": `url(/stills/tall/${still}.webp)` } as CSSProperties}>{children}</section>
);

export default function Page() {
  return (
    <>
      <a className="skip" href="#starz" data-go={REST.starz}>Skip to the work</a>
      <Walk />
      <Nav />
      <main>
        <Chapter id="top" n={0} length={130} still="top">
          <Sheet on={hero.on} off={hero.off} className="hero">
            <>
              <h1><span className="vh">{profile.name}. </span>{hero.title}</h1>
              <p className="lead">{hero.lead}</p>
            </>
            <div className="acts"><Act href="#starz" mark="down">{hero.work}</Act><Ref href={profile.resume}>{hero.resume}</Ref></div>
          </Sheet>
          <p className="tag" data-on={hero.on} data-off={0.26}>{hero.crane} <a href={profile.resume} target="_blank" rel="noopener noreferrer">{hero.flat}</a></p>
        </Chapter>

        <Chapter id="above" n={1} length={100} still="above">
          <p className="strips" data-on={above.on} data-off={above.off}>
            {above.lines.map((l, i) => <span key={l} style={{ "--i": i } as CSSProperties}><span>{l} </span></span>)}
          </p>
        </Chapter>

        <Chapter id="starz" n={2} length={260} still="starz">
          <Sheet on={starz.on} off={starz.off}>
            <><h2>{starz.name}</h2><p className="lead">{starz.lead}</p></>
            <Turns items={starz.turns} />
            <><Stack items={starz.stack} /><div className="acts"><Act href={starz.links[0].href}>{starz.links[0].label}</Act><Ref href={starz.links[1].href}>{starz.links[1].label}</Ref></div></>
          </Sheet>
        </Chapter>

        <Chapter id="kandy" n={3} length={320} still="kandy">
          <Sheet on={kandy.on} off={kandy.off}>
            <><h2>{kandy.name}</h2><p className="lead">{kandy.lead}</p></>
            <Turns items={kandy.turns} />
            <><Stack items={kandy.stack} /><div className="acts"><Act href={kandy.links[0].href}>{kandy.links[0].label}</Act><Ref href={kandy.links[1].href}>{kandy.links[1].label}</Ref></div></>
          </Sheet>
        </Chapter>

        <Chapter id="calling" n={4} length={210} still="calling">
          <Sheet on={calling.on} off={calling.off} offTall={calling.offTall}>
            <><h2>{calling.name}</h2><p className="lead">{calling.lead}</p></>
            <Turns items={calling.turns} />
            <><Stack items={calling.stack} /><div className="acts"><Act href={calling.links[0].href}>{calling.links[0].label}</Act></div></>
          </Sheet>
          <div className="pond" data-on={calling.pond.on} data-on-tall={calling.pond.onTall} data-off={calling.off} data-pond>
            <p>{calling.pond.hint}</p>
            <div className="pond-row">
              <fieldset><legend className="vh">Which build answers</legend>
                <label><input type="radio" name="build" value={calling.pond.slow} defaultChecked /><span>{calling.pond.before}</span></label>
                <label><input type="radio" name="build" value={calling.pond.fast} /><span>{calling.pond.now}</span></label>
              </fieldset>
              <button type="button" data-ask>{calling.pond.call}</button>
              <output data-answer aria-live="polite">0.0 s</output>
            </div>
          </div>
        </Chapter>

        <Chapter id="sites" n={5} length={420} still="sites">
          <Sheet on={sites.on} off={sites.off} className="placard" label={sites.name}>
            <div className="turns">
              {sites.items.map((s) => (
                <div className="turn" key={s.id} data-at={s.at}>
                  <h2>{s.name}</h2>
                  <p className="kind">{s.kind}</p>
                  <p className="lead">{s.line}</p>
                  <Stack items={s.stack} />
                  <div className="acts"><Act href={s.url}>Open the site</Act></div>
                </div>
              ))}
            </div>
            <div className="steps">
              <button type="button" data-step="-1" aria-label="Previous website"><Icon mark="back" /></button>
              <button type="button" data-step="1" aria-label="Next website"><Icon mark="next" /></button>
            </div>
          </Sheet>
        </Chapter>

        <Chapter id="readora" n={6} length={130} still="readora">
          <Sheet on={reader.on} off={reader.off}>
            <><h2>{reader.name}</h2><p className="big">{reader.signal}</p></>
            <p className="lead">{reader.lead}</p>
            <><Stack items={reader.stack} /><div className="acts"><Act href={reader.links[0].href}>{reader.links[0].label}</Act></div></>
          </Sheet>
        </Chapter>

        <Chapter id="career" n={7} length={360} still="career">
          <article className="scroll" data-on={career.on} data-off={career.off}>
            <h2>{career.name}</h2>
            <ol>
              {career.steps.map((e) => (
                <li key={e.when + e.title} data-at={e.at}>
                  <div><div className="entry">
                    <p className="when">{e.when}</p>
                    <h3>{e.title}</h3>
                    <p className="where">{e.where}</p>
                    {e.bullets.length > 0 && <div className="more"><ul>{e.bullets.map((b) => <li key={b}>{b}</li>)}</ul></div>}
                  </div></div>
                </li>
              ))}
            </ol>
          </article>
        </Chapter>

        <Chapter id="contact" n={8} length={200} still="contact">
          <article className="letter" data-on={letter.on}>
            <h2>{letter.name}</h2>
            <p className="lead">{letter.lead}<span data-clock hidden> It’s <time /> here.</span></p>
            <div className="acts"><Act href={letter.links.whatsapp}>WhatsApp</Act><Act href={letter.links.email}>Email</Act></div>
            <p className="others"><Ref href={letter.links.linkedin}>LinkedIn</Ref><Ref href={letter.links.github}>GitHub</Ref><Ref href={letter.links.resume}>Résumé</Ref></p>
            <a className="sign" href="#top" data-go={REST.top} aria-label="Back to the start"><Hanko /></a>
          </article>
        </Chapter>
      </main>
    </>
  );
}
