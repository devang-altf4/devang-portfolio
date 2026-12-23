export type Tier = 'high' | 'mid' | 'low';
/** What each class of device gets. The walk is the same; only the density of the forest changes. */
export const TIERS = {
  high: { post: true, samples: 4, beams: 16, keep: 1, blades: 2100, range: 24, flats: 230, petals: 620, far: 2600, shadow: 2048, aniso: 8, ink: 2048, dpr: 1.5, mirror: 960 },
  mid: { post: true, samples: 4, beams: 8, keep: 0.62, blades: 1000, range: 17, flats: 130, petals: 380, far: 1700, shadow: 1024, aniso: 4, ink: 1024, dpr: 1, mirror: 640 },
  low: { post: false, samples: 0, beams: 0, keep: 0.42, blades: 520, range: 12, flats: 80, petals: 200, far: 800, shadow: 1024, aniso: 2, ink: 1024, dpr: 1.4, mirror: 256 },
} as const;
