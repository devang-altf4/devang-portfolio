import * as THREE from 'three';
import { clamp, mix, noise2, smooth } from './rng';

/** The walk, in metres. It starts at the bottom of the avenue and ends on a hilltop. */
const WALK: [number, number][] = [
  [0, 26], [0, 8], [0, -10], [1.4, -28], [5, -46], [9, -64], [8, -84], [1, -101], [-5, -117], [-3, -133], [6, -147], [10, -160], [4, -176], [-7, -190], [-15, -206], [-15, -222], [-8, -237], [-1, -252], [1, -268], [0, -280],
];
export const walk = new THREE.CatmullRomCurve3(WALK.map(([x, z]) => new THREE.Vector3(x, 0, z)), false, 'centripetal');
export const POND = { x: 23, z: -146, rx: 17, rz: 13, y: -0.42 };
export const HILL = { x: 0, z: -276, y: 9 };

// world bounds of the baked field
export const X0 = -80, Z0 = -340, W = 160, D = 384, GX = 256, GZ = 614;

const steps = walk.getSpacedPoints(900);
const dist = new Float32Array(GX * GZ).fill(40);
for (const p of steps) {
  const cx = (p.x - X0) / W * (GX - 1), cz = (p.z - Z0) / D * (GZ - 1), r = 26;
  for (let j = Math.max(0, Math.floor(cz - r)); j <= Math.min(GZ - 1, cz + r); j++) for (let i = Math.max(0, Math.floor(cx - r)); i <= Math.min(GX - 1, cx + r); i++) {
    const dx = X0 + (i / (GX - 1)) * W - p.x, dz = Z0 + (j / (GZ - 1)) * D - p.z, d = Math.hypot(dx, dz), k = j * GX + i;
    if (d < dist[k]) dist[k] = d;
  }
}
const sample = (a: Float32Array, x: number, z: number) => {
  const u = clamp((x - X0) / W, 0, 0.9999) * (GX - 1), v = clamp((z - Z0) / D, 0, 0.9999) * (GZ - 1), i = Math.floor(u), j = Math.floor(v), k = j * GX + i;
  return mix(mix(a[k], a[k + 1], u - i), mix(a[k + GX], a[k + GX + 1], u - i), v - j);
};
export const pathDist = (x: number, z: number) => sample(dist, x, z);

const pondD = (x: number, z: number) => Math.hypot((x - POND.x) / POND.rx, (z - POND.z) / POND.rz) + (noise2(x * 0.16 + 3, z * 0.16) - 0.5) * 0.28;
const shape = (x: number, z: number) => {
  const near = 1 - smooth(1.5, 13, pathDist(x, z));
  let h = (noise2(x * 0.045 + 7, z * 0.045) - 0.42) * 3.1 * (1 - near * 0.93) + (noise2(x * 0.19, z * 0.19) - 0.5) * 0.45 * (1 - near * 0.8);
  h += smooth(-238, -274, z) * HILL.y * (1 - smooth(14, 46, Math.abs(x - HILL.x)) * 0.45);
  h -= smooth(-286, -336, z) * 34;
  const p = pondD(x, z); h = mix(mix(-1.5, 0.05, smooth(0.72, 1.12, p)), h, smooth(1.0, 1.7, p));
  return h;
};
const heights = new Float32Array(GX * GZ);
for (let j = 0; j < GZ; j++) for (let i = 0; i < GX; i++) heights[j * GX + i] = shape(X0 + (i / (GX - 1)) * W, Z0 + (j / (GZ - 1)) * D);
export const heightAt = (x: number, z: number) => sample(heights, x, z);
export const inPond = (x: number, z: number, pad = 1) => pondD(x, z) < pad;

/** Height, path distance, petal cover and shade in one texture the shaders can read anywhere. */
export const bakeField = (trees: { x: number; z: number; s: number }[]) => {
  const cover = new Float32Array(GX * GZ), shade = new Float32Array(GX * GZ);
  for (const t of trees) {
    const R = 5.6 * t.s, cx = (t.x - X0) / W * (GX - 1), cz = (t.z - Z0) / D * (GZ - 1), r = Math.ceil(R / W * GX);
    for (let j = Math.max(0, Math.floor(cz - r)); j <= Math.min(GZ - 1, cz + r); j++) for (let i = Math.max(0, Math.floor(cx - r)); i <= Math.min(GX - 1, cx + r); i++) {
      const d = Math.hypot(X0 + (i / (GX - 1)) * W - t.x, Z0 + (j / (GZ - 1)) * D - t.z), k = j * GX + i;
      cover[k] = Math.max(cover[k], 1 - smooth(R * 0.35, R, d)); shade[k] = Math.max(shade[k], 1 - smooth(0.4 * t.s, 2.1 * t.s, d));
    }
  }
  const px = new Uint16Array(GX * GZ * 4), hf = THREE.DataUtils.toHalfFloat;
  for (let k = 0; k < GX * GZ; k++) { px[k * 4] = hf(heights[k]); px[k * 4 + 1] = hf(dist[k]); px[k * 4 + 2] = hf(cover[k]); px[k * 4 + 3] = hf(shade[k]); }
  const t = new THREE.DataTexture(px, GX, GZ, THREE.RGBAFormat, THREE.HalfFloatType);
  t.minFilter = t.magFilter = THREE.LinearFilter; t.needsUpdate = true;
  return t;
};
export const FIELD = /* glsl */ `
uniform sampler2D uField;
vec4 field(vec2 xz){ return texture2D(uField, (vec2((xz.x - ${X0.toFixed(1)}) / ${W.toFixed(1)}, (xz.y - ${Z0.toFixed(1)}) / ${D.toFixed(1)}) * vec2(${(GX - 1).toFixed(1)}, ${(GZ - 1).toFixed(1)}) + .5) / vec2(${GX.toFixed(1)}, ${GZ.toFixed(1)})); }
`;
