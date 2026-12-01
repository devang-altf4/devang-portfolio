import { caseStudies, frontendWork, readora, type ModuleSlug } from "@/content/site";

type Preview = { poster: string; alt: string; video?: string; aspect: number };

/*
 * The chip screens are a few hundred pixels wide, so they get their own small
 * textures in /media/pipeline (~40 KB stills, ~200 KB 8–10 s loops) instead of
 * the full-size captures the module pages use.
 */
const tex = (name: string) => `/media/pipeline/${name}`;

export const previews: Record<ModuleSlug, Preview> = {
  ai: {
    poster: tex("ai.webp"),
    alt: caseStudies[0].steps[0].alt,
    aspect: 1920 / 1363,
  },
  voice: {
    poster: tex("voice.webp"),
    alt: caseStudies[2].steps[0].alt,
    aspect: 1860 / 1125,
  },
  frontend: {
    poster: tex("frontend.webp"),
    alt: frontendWork[0].name,
    video: tex("frontend.mp4"),
    aspect: 1280 / 800,
  },
  mobile: {
    poster: tex("mobile.webp"),
    alt: readora.name,
    video: tex("mobile.mp4"),
    aspect: 288 / 640,
  },
};
