import { ImageResponse } from "next/og";
import { readFile } from "node:fs/promises";
import path from "node:path";
import { profile } from "@/content/site";

export const alt = `${profile.name} — ${profile.role}`;
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";

const DISPLAY_FONT = "Cinzel";

async function ttf(family: string, weight: number): Promise<ArrayBuffer | null> {
  try {
    const css = await fetch(
      `https://fonts.googleapis.com/css2?family=${encodeURIComponent(family)}:wght@${weight}`
    ).then((r) => r.text());
    const url = css.match(/src: url\((.+?)\) format\('(?:opentype|truetype)'\)/)?.[1];
    return url ? await fetch(url).then((r) => r.arrayBuffer()) : null;
  } catch {
    return null;
  }
}

export default async function OpengraphImage() {
  const [bg, display, body] = await Promise.all([
    readFile(path.join(process.cwd(), "public/media/arch/poster-1.jpg")),
    ttf(DISPLAY_FONT, 600),
    ttf("Hanken Grotesk", 500),
  ]);
  const fonts = [
    display && { name: DISPLAY_FONT, data: display, weight: 600 as const, style: "normal" as const },
    body && { name: "Hanken Grotesk", data: body, weight: 500 as const, style: "normal" as const },
  ].filter((f): f is NonNullable<typeof f> => Boolean(f));

  return new ImageResponse(
    (
      <div style={{ width: "100%", height: "100%", display: "flex", position: "relative", background: "#080b11" }}>
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src={`data:image/jpeg;base64,${bg.toString("base64")}`}
          width={1200}
          height={630}
          style={{ position: "absolute", top: 0, left: 0, objectFit: "cover" }}
          alt=""
        />
        <div
          style={{
            position: "absolute",
            top: 0,
            left: 0,
            width: 1200,
            height: 630,
            display: "flex",
            flexDirection: "column",
            justifyContent: "center",
            padding: "0 80px",
            background: "linear-gradient(90deg, rgba(8,11,17,0.92) 0%, rgba(8,11,17,0.6) 52%, rgba(8,11,17,0.18) 85%)",
            color: "#f4f1ea",
            fontFamily: body ? "Hanken Grotesk" : "sans-serif",
          }}
        >
          <div style={{ fontFamily: display ? DISPLAY_FONT : "serif", fontSize: 102, lineHeight: 0.95, letterSpacing: -2 }}>
            {profile.name}
          </div>
          <div style={{ marginTop: 28, maxWidth: 640, fontSize: 30, lineHeight: 1.35, color: "rgba(244,241,234,0.85)" }}>
            {`${profile.role} — 3D interactive frontends, voice AI, multi-agent systems`}
          </div>
          <div style={{ marginTop: 22, display: "flex", alignItems: "center", gap: 12, fontSize: 24, color: "#d4b07a" }}>
            <div style={{ width: 10, height: 10, borderRadius: 999, background: "#d4b07a" }} />
            {`${profile.availability} · ${profile.location}`}
          </div>
        </div>
      </div>
    ),
    { ...size, fonts }
  );
}
