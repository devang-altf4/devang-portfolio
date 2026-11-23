import { ImageResponse } from "next/og";
import { readFile } from "node:fs/promises";
import path from "node:path";
import { profile } from "@/content/site";

export const alt = `${profile.name} — ${profile.role}`;
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";

const DISPLAY_FONT = "Syne";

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
    readFile(path.join(process.cwd(), "public/media/silicon/og.jpg")),
    ttf(DISPLAY_FONT, 800),
    ttf("Chakra Petch", 500),
  ]);
  const fonts = [
    display && { name: DISPLAY_FONT, data: display, weight: 800 as const, style: "normal" as const },
    body && { name: "Chakra Petch", data: body, weight: 500 as const, style: "normal" as const },
  ].filter((f): f is NonNullable<typeof f> => Boolean(f));

  return new ImageResponse(
    (
      <div style={{ width: "100%", height: "100%", display: "flex", position: "relative", background: "#05040a" }}>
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
            background: "linear-gradient(90deg, rgba(5,4,10,0.92) 0%, rgba(5,4,10,0.68) 54%, rgba(5,4,10,0.22) 100%)",
            color: "#f8f7fc",
            fontFamily: body ? "Chakra Petch" : "sans-serif",
          }}
        >
          <div style={{ fontFamily: display ? DISPLAY_FONT : "sans-serif", fontWeight: 800, fontSize: 94, lineHeight: 0.96, letterSpacing: -2, color: "#facc15" }}>
            {profile.name.toUpperCase()}
          </div>
          <div style={{ marginTop: 26, maxWidth: 680, fontSize: 28, lineHeight: 1.35, color: "rgba(248,247,252,0.88)" }}>
            {`${profile.role} — voice AI, multi-agent systems & 3D frontends`}
          </div>
          <div style={{ marginTop: 22, display: "flex", alignItems: "center", gap: 12, fontSize: 22, color: "#a855f7", letterSpacing: 2 }}>
            <div style={{ width: 10, height: 10, borderRadius: 999, background: "#facc15" }} />
            {`${profile.availability.toUpperCase()} · ${profile.location.toUpperCase()}`}
          </div>
        </div>
      </div>
    ),
    { ...size, fonts }
  );
}
