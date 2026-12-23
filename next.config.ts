import type { NextConfig } from "next";

/** The old project pages live on as places in the walk. */
const MOVED = { ai: "starz", voice: "calling", frontend: "sites", mobile: "readora" };

const nextConfig: NextConfig = {
  images: { unoptimized: true },
  redirects: async () => Object.entries(MOVED).map(([from, to]) => ({ source: `/work/${from}`, destination: `/#${to}`, permanent: false })),
  headers: async () => [{ source: "/:dir(world|stills)/:path*", headers: [{ key: "Cache-Control", value: "public, max-age=2592000, stale-while-revalidate=86400" }] }],
};

export default nextConfig;
