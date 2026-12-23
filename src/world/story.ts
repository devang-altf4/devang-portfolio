import { clamp, smooth } from './rng';

/**
 * The walk, written as a list of moments. The whole number is the chapter, the fraction is how far through it you are:
 * 0 name, 1 above the trees, 2 STARZ, 3 Kandy Cars, 4 calling agent, 5 websites, 6 Readora, 7 career, 8 letter.
 */
type V3 = [number, number, number];
/** `fit` is the half-width the shot must keep in frame, as a slope; narrow screens widen the lens to honour it. */
type Shot = { s: number; gate?: number; p: V3; t: V3; fov: number; day: number; fit?: number; tall?: { p?: V3; t?: V3; fov?: number }; };
export const SHOTS: Shot[] = [
  { s: 0, p: [0, 1.62, 11.4], t: [0, 3.15, -16], fov: 42, day: 0, fit: 0.62, tall: { p: [0, 1.75, 9.5], t: [0, 2.6, -16], fov: 56 } },
  { s: 0.3, p: [0.1, 1.72, 8.6], t: [0.2, 3.1, -16], fov: 42, day: 0, fit: 0.62, tall: { p: [0, 1.8, 6.8], t: [0, 2.6, -16], fov: 56 } },
  { s: 0.72, gate: 0.68, p: [1.35, 2.1, -4], t: [2.05, 2.3, -16], fov: 44, day: 0, tall: { p: [-2.6, 2.1, -4], t: [-3.55, 2.3, -16], fov: 56 } },
  { s: 0.92, gate: 1, p: [2.05, 2.22, -14.4], t: [2.2, 2.9, -26], fov: 50, day: 0.05, tall: { p: [-3.55, 2.22, -14.4], t: [-3, 2.9, -26], fov: 58 } },
  { s: 1.0, p: [2.3, 3.3, -19.5], t: [4.2, 8, -34], fov: 52, day: 0.3, tall: { p: [-2.6, 3.3, -19.5], t: [0, 8, -34], fov: 60 } },
  { s: 1.26, p: [3.4, 15.5, -31], t: [12, 14.2, -80], fov: 50, day: 1, tall: { fov: 62 } },
  { s: 1.62, p: [6.4, 16.4, -42], t: [15, 12.4, -92], fov: 48, day: 1, tall: { fov: 62 } },
  { s: 1.86, p: [8.2, 9, -52], t: [13.6, 1.6, -72], fov: 46, day: 1.55, tall: { fov: 58 } },
  { s: 2.07, p: [8.4, 1.72, -60.4], t: [11.2, 1.75, -73.4], fov: 42, day: 2, tall: { p: [9.2, 1.7, -59.5], t: [14.2, 0.35, -73.4], fov: 58 } },
  { s: 2.96, p: [8.6, 2.1, -76.5], t: [1.5, 1.9, -93], fov: 46, day: 2.45, tall: { fov: 58 } },
  { s: 3.1, p: [1.6, 1.66, -94.2], t: [-6.8, 1.6, -104.6], fov: 42, day: 3, tall: { p: [2, 1.7, -92.4], t: [-6, 0.35, -104.6], fov: 58 } },
  { s: 3.97, p: [-1, 2.2, -111], t: [6, 1.4, -132], fov: 46, day: 3.5, tall: { fov: 58 } },
  { s: 4.12, p: [13.2, 1.7, -128.6], t: [21.4, 1.25, -150], fov: 45, day: 4, tall: { p: [15.5, 1.75, -128.8], t: [24.4, -0.9, -150], fov: 60 } },
  { s: 4.8, p: [13.9, 1.5, -129.6], t: [22, 1.2, -150.5], fov: 45, day: 4, tall: { p: [16.8, 1.6, -130.6], t: [25, -0.8, -151], fov: 60 } },
  { s: 4.97, p: [9.8, 1.9, -152], t: [5, 1.5, -170], fov: 46, day: 4.6, tall: { fov: 58 } },
];

/** Something worth stopping for: its middle, the way it faces, and its size. */
export type Subject = { c: V3; n: V3; w: number; h: number };
/** Stands the camera squarely in front of a subject. The words take the left of the screen up to `clear` (0 to 1); on tall screens they take everything below `clear` instead. The subject gets the rest. */
export const framed = (o: Subject, s: number, day: number, aspect: number, tall: boolean, drift = 0, clear = 0.36): Shot => {
  const fov = tall ? 54 : 40, ty = Math.tan((fov * Math.PI) / 360), tx = ty * aspect, l = 2 * clear - 1 + 0.05, r = 0.95;
  const top = 0.095, D = tall ? Math.max(o.w / 2 / (0.93 * tx), o.h / 2 / ((clear - top) * 0.95 * ty)) : Math.max(o.w / (r - l) / tx, o.h / 2 / (0.7 * ty)), nx = tall ? 0 : (l + r) / 2, ny = tall ? 1 - (top + clear) : 0.02;
  const side = -nx * tx * D + drift * (tall ? 0.4 : 1), up = -ny * ty * D, R: V3 = [o.n[2], 0, -o.n[0]];
  const p: V3 = [o.c[0] + o.n[0] * D + R[0] * side, o.c[1] + 0.1 + up * 0.35, o.c[2] + o.n[2] * D + R[2] * side], t: V3 = [o.c[0] + R[0] * side * 0.94, o.c[1] + up, o.c[2] + R[2] * side * 0.94];
  return { s, p, t, fov, day };
};
/** Every beat arrives, holds still for most of its time, and leaves. */
export const HOLD = [0.2, 0.86] as const;
export const beats = (list: Subject[], from: number, to: number, day: number, aspect: number, tall: boolean, clear: number, dayEnd = day): Shot[] => {
  const n = list.length, step = (to - from) / n; return list.flatMap((o, i) => { const a = from + i * step, d = day + ((dayEnd - day) * i) / n; return [framed(o, a + step * HOLD[0], d, aspect, tall, -0.14, clear), framed(o, a + step * HOLD[1], d, aspect, tall, 0.14, clear)]; });
};
/** The climb stops at every lantern: `back` gives the spot on the path that many metres before it. */
export const climb = (lamps: V3[], back: (i: number, d: number) => V3, aspect: number, tall: boolean): Shot[] => lamps.flatMap((l, i) => {
  const fov = tall ? 60 : 46, ty = Math.tan((fov * Math.PI) / 360), tx = ty * aspect, nx = tall ? (i % 2 ? -0.22 : 0.22) : i % 2 ? 0.2 : 0.46, ny = tall ? 0.36 : 0.02;
  const shot = (s: number, d: number): Shot => { const p = back(i, d), v = [l[0] - p[0], 0, l[2] - p[2]], D = Math.hypot(v[0], v[2]), r = [-v[2] / D, v[0] / D]; return { s, p, t: [l[0] - r[0] * nx * tx * D, l[1] - ny * ty * D, l[2] - r[1] * nx * tx * D], fov, day: 6 }; };
  const at = lanternAt(i, lamps.length); return [shot(at - 0.004, tall ? 9.4 : 8.8), shot(at + 0.058, tall ? 7.6 : 6.9)];
});
export const lanternAt = (i: number, n: number) => 7.1 + (i / n) * 0.76;
export const NIGHT_SHOTS: Shot[] = [
    { s: 7.0, p: [-14.4, 1.8, -221], t: [-6.5, 3, -244], fov: 48, day: 6, tall: { p: [-14.4, 2.2, -221], t: [-6.5, -1.6, -244], fov: 60 } },
  { s: 7.9, p: [0.2, 8.6, -264], t: [0.6, 11, -284], fov: 48, day: 6.05, tall: { p: [0.2, 9.1, -262.5], t: [0.6, 6.6, -284], fov: 60 } },
  { s: 8.06, p: [0, 10.3, -272], t: [0.4, 11.6, -294], fov: 46, day: 6.6, tall: { fov: 58 } },
  { s: 8.42, p: [0.2, 10.6, -273.6], t: [-0.6, 13.35, -296], fov: 46, day: 7, tall: { t: [0, 11.9, -296], fov: 56 } },
  { s: 9, p: [0.2, 10.62, -274.2], t: [-0.6, 13.4, -296], fov: 46, day: 7, tall: { t: [0, 11.95, -296], fov: 56 } },
];

/** Smooth, never overshooting: a shot that holds still really holds still. */
export const track = (xs: number[], ys: number[][]) => {
  const n = xs.length, dim = ys[0].length, m = ys.map(() => new Array<number>(dim).fill(0));
  for (let d = 0; d < dim; d++) for (let i = 1; i < n - 1; i++) { const h0 = xs[i] - xs[i - 1], h1 = xs[i + 1] - xs[i], a = (ys[i][d] - ys[i - 1][d]) / h0, b = (ys[i + 1][d] - ys[i][d]) / h1; m[i][d] = a * b <= 0 ? 0 : (3 * (h0 + h1)) / ((2 * h1 + h0) / a + (h1 + 2 * h0) / b); }
  return (x: number, out: number[] = new Array(dim)) => {
    if (x <= xs[0]) { for (let d = 0; d < dim; d++) out[d] = ys[0][d]; return out; } if (x >= xs[n - 1]) { for (let d = 0; d < dim; d++) out[d] = ys[n - 1][d]; return out; }
    let i = 0; while (x > xs[i + 1]) i++; const h = xs[i + 1] - xs[i], t = (x - xs[i]) / h, t2 = t * t, t3 = t2 * t;
    for (let d = 0; d < dim; d++) out[d] = (2 * t3 - 3 * t2 + 1) * ys[i][d] + (t3 - 2 * t2 + t) * h * m[i][d] + (-2 * t3 + 3 * t2) * ys[i + 1][d] + (t3 - t2) * h * m[i + 1][d];
    return out;
  };
};
export const cameraTrack = (list: Shot[], tall: boolean, aspect: number, gate: { x: number; y: number }) => { const shots = [...list].sort((a, b) => a.s - b.s); return track(shots.map((s) => s.s), shots.map((s) => {
  const o = tall ? s.tall : undefined; let p = o?.p ?? s.p, t = o?.t ?? s.t;
  if (s.gate) { p = [gate.x * s.gate, gate.y, p[2]]; if (s.gate < 1) t = [gate.x, gate.y, t[2]]; else t = [gate.x * 0.9, gate.y + 0.5, t[2]]; } let fov = o?.fov ?? s.fov;
  if (!tall) { const need = s.fit ?? 0.5; fov = Math.max(fov, Math.min(62, (2 * Math.atan(need / Math.min(aspect, 1.9)) * 180) / Math.PI)); }
  return [...p, ...t, fov, s.day];
})); };

/** Where the crane is, which way it faces, whether it is flying, and how folded it is. */
type CraneKey = { s: number; gate?: boolean; p: V3; yaw: number; pitch?: number; roll?: number; air: number; size: number; fold?: number; tall?: V3 };
export const CRANE: CraneKey[] = [
  { s: 0, p: [2.15, 3.5, 0.6], yaw: 2.45, pitch: -0.12, roll: 0.22, air: 1, size: 0.95, tall: [1.5, 6.6, -6] },
  { s: 0.34, p: [2.6, 3.7, -5], yaw: 2.9, pitch: 0, roll: 0.25, air: 1, size: 0.9, tall: [0.6, 4.2, -9] },
  { s: 0.7, gate: true, p: [2.05, 2.45, -13], yaw: 3.14, air: 1, size: 0.62, tall: [-3.55, 2.45, -13] },
  { s: 0.86, gate: true, p: [2.1, 2.7, -21], yaw: 3.1, pitch: -0.3, air: 1, size: 0.75, tall: [-3.4, 2.7, -21] },
  { s: 1.0, p: [4.4, 9.5, -31], yaw: 2.9, pitch: -0.6, air: 1, size: 1.1, tall: [0, 9.5, -31] },
  { s: 1.26, p: [8.2, 14.6, -47], yaw: 2.9, pitch: -0.05, roll: -0.15, air: 1, size: 1.6, tall: [5.6, 14.4, -47] },
  { s: 1.62, p: [11, 14.2, -60], yaw: 2.95, pitch: 0.1, roll: 0.15, air: 1, size: 1.6, tall: [8.6, 14.2, -60] },
  { s: 1.86, p: [12.6, 5, -67], yaw: 2.6, pitch: 0.5, air: 1, size: 0.9 },
  { s: 2.06, p: [14.4, 2.92, -73.1], yaw: -0.9, air: 0, size: 0.5 },
  { s: 2.78, p: [14.4, 2.92, -73.1], yaw: -0.9, air: 0, size: 0.5 },
  { s: 2.92, p: [5, 3.4, -86], yaw: 3.5, air: 1, size: 0.7 },
  { s: 3.1, p: [-3.4, 2.9, -103.1], yaw: 0.9, air: 0, size: 0.5 },
  { s: 3.8, p: [-3.4, 2.9, -103.1], yaw: 0.9, air: 0, size: 0.5 },
  { s: 3.95, p: [5, 3, -128], yaw: 2.4, air: 1, size: 0.75 },
  { s: 4.1, p: [21.4, 0.62, -141.6], yaw: -0.9, air: 0, size: 1.05 },
  { s: 4.82, p: [21.4, 0.62, -141.6], yaw: -0.9, air: 0, size: 1.05 },
  { s: 4.97, p: [7, 2.6, -165], yaw: 3.5, air: 1, size: 0.8 },
];

/** Shadows are drawn once for each of these, in the light of that hour. */
export const PLACES: { from: number; to: number; c: V3; r: number; day: number }[] = [
  { from: -1, to: 0.96, c: [0, 0, -9], r: 44, day: 0 }, { from: 0.96, to: 1.8, c: [9, 0, -70], r: 74, day: 1 }, { from: 1.8, to: 2.9, c: [12, 0, -71], r: 30, day: 2 }, { from: 2.9, to: 3.92, c: [-3, 0, -102], r: 30, day: 3 },
  { from: 3.92, to: 4.93, c: [22, 0, -145], r: 40, day: 4 }, { from: 4.93, to: 6.0, c: [-7, 0, -188], r: 38, day: 5 }, { from: 6.0, to: 8.16, c: [-8, 4, -240], r: 48, day: 6 }, { from: 8.16, to: 20, c: [0, 8, -286], r: 34, day: 7 },
];
export const placeAt = (s: number) => { const i = PLACES.findIndex((p) => s < p.to), p = PLACES[i < 0 ? PLACES.length - 1 : i], w = 0.05; return { i: i < 0 ? PLACES.length - 1 : i, p, k: Math.min(p.from < 0 ? 1 : smooth(p.from, p.from + w, s), p.to > 10 ? 1 : 1 - smooth(p.to - w, p.to, s)) }; };
export const during = (s: number, a: number, b: number) => clamp((s - a) / (b - a));

/** Where each chapter's moments fall, shared with the page so words and camera change together. */
export const BEATS = { starz: [2.12, 2.88], kandy: [3.14, 3.86], sites: [4.985, 5.96], career: [7.06, 7.9] } as const;
export const beatAt = (k: keyof typeof BEATS, n: number, s: number) => { const [a, b] = BEATS[k]; return Math.min(n - 1, Math.max(0, Math.floor(((s - a) / (b - a)) * n))); };

const holds = (k: 'starz' | 'kandy' | 'sites', n: number): [number, number][] => { const [a, b] = BEATS[k], w = (b - a) / n; return Array.from({ length: n }, (_, i) => [a + w * (i + HOLD[0]), a + w * (i + HOLD[1])]); };
/** The stretches of the walk where the picture is composed and it is good to stand still. */
export const RESTS: [number, number][] = [[-1, 0.24], [1.22, 1.64], ...holds('starz', 4), ...holds('kandy', 2), [4.16, 4.84], ...holds('sites', 7), [6.16, 6.84], ...Array.from({ length: 7 }, (_, i): [number, number] => [lanternAt(i, 7) - 0.004, lanternAt(i, 7) + 0.062]), [8.64, 10]];
