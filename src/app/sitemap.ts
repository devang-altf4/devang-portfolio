import type { MetadataRoute } from "next";
import { modules, profile, routes } from "@/content/site";

export default function sitemap(): MetadataRoute.Sitemap {
  return [
    { url: profile.site, changeFrequency: "monthly", priority: 1 },
    ...modules.map(({ slug }) => ({
      url: new URL(routes.work(slug), profile.site).href,
      changeFrequency: "monthly" as const,
      priority: 0.8,
    })),
  ];
}
