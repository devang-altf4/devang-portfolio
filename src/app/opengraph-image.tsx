import { ImageResponse } from "next/og";
import { copy, modules, profile } from "@/content/site";

export const alt = `${profile.name} — ${copy.pipeline.heading.replaceAll("*", "")}`;
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";

/** League Spartan TTF for Satori, fetched at build time; falls back to the default face. */
async function spartan(): Promise<ArrayBuffer | null> {
  try {
    const css = await fetch("https://fonts.googleapis.com/css2?family=League+Spartan:wght@800").then((r) => r.text());
    const url = css.match(/src: url\((.+?)\) format\('(?:opentype|truetype)'\)/)?.[1];
    return url ? await fetch(url).then((r) => r.arrayBuffer()) : null;
  } catch {
    return null;
  }
}

export default async function OpengraphImage() {
  const display = await spartan();
  return new ImageResponse(
    (
      <div style={{
        fontFamily: display ? "League Spartan" : undefined,
        width: "100%", height: "100%", position: "relative", display: "flex", color: "#f8f7fc",
        background: "radial-gradient(ellipse at 80% 53%, #211733, #0c0916 52%, #05040a 88%)",
        padding: 68, flexDirection: "column", justifyContent: "center",
      }}>
        <div style={{ display: "flex", marginBottom: 20, color: "#facc15", fontSize: 18, letterSpacing: 3 }}>
          {copy.hero.status}
        </div>
        <div style={{ display: "flex", flexDirection: "column", fontSize: 104, fontWeight: 800, lineHeight: 0.92, letterSpacing: -6 }}>
          {copy.hero.heading.split(" ").map((word, index) => (
            <span key={word} style={{ color: index ? "#facc15" : "#f8f7fc" }}>{word}</span>
          ))}
        </div>
        <div style={{ display: "flex", width: 525, fontSize: 31, marginTop: 30, color: "#c5bdd5" }}>{copy.hero.lead}</div>
        <div style={{ position: "absolute", left: 700, top: 92, width: 425, height: 460, display: "flex", flexDirection: "column", justifyContent: "space-around" }}>
          <div style={{ position: "absolute", width: 4, height: 490, top: -15, left: 23, background: "#facc15", boxShadow: "0 0 23px #facc15" }} />
          {modules.map((module, index) => (
            <div key={module.slug} style={{ display: "flex", alignItems: "center" }}>
              <div style={{ width: 19, height: 19, marginLeft: 16, border: `3px solid ${module.color}`, background: "#0c0916", borderRadius: 22, boxShadow: `0 0 14px ${module.color}` }} />
              <div style={{ width: 62 + index * 13, height: 2, background: module.color }} />
              <div style={{ padding: "13px 18px", color: module.color, border: `2px solid ${module.color}`, background: "#0c0916", borderRadius: 5, boxShadow: `0 0 24px ${module.color}55`, display: "flex", fontSize: 22 }}>
                {module.label}
              </div>
            </div>
          ))}
        </div>
      </div>
    ),
    { ...size, fonts: display ? [{ name: "League Spartan", data: display, weight: 800 as const, style: "normal" as const }] : [] },
  );
}
