import * as THREE from 'three';
import { LAMPS } from './glsl';

/**
 * One day in the forest. Each stop on the walk has its own light; everything in
 * between is interpolated. Colours are written as you would mix them on screen.
 */
type Sky = {
  sun: [azimuth: number, elevation: number]; sunCol: string; sunK: number; sky: string; skyK: number; gnd: string; gndK: number;
  fog: string; fogSun: string; fogP: [number, number, number, number];
  zen: string; mid: string; hor: string; glow: string; glowK: number;
  shade: string; body: string; lit: string; thru: string; thruK: number;
  grassA: string; grassB: string; cloudLit: string; cloudShade: string; cloudA: number; far: string; stars: number; night: number; bloom: number;
};

const morning: Sky = {
  sun: [4, 16.5], sunCol: '#ffd39b', sunK: 2.6, sky: '#d2d2ea', skyK: 0.8, gnd: '#c4b49a', gndK: 0.38,
  fog: '#d0bccb', fogSun: '#ffd9ae', fogP: [0.0068, 0.0085, 0.5, 0], zen: '#79acE4', mid: '#c9cbe8', hor: '#fdd6b8', glow: '#ffc885', glowK: 0.62,
  shade: '#b97b9f', body: '#f1bfd0', lit: '#fff5f3', thru: '#ffb795', thruK: 0.42,
  grassA: '#2b4a22', grassB: '#8fae48', cloudLit: '#fff0e2', cloudShade: '#c3a9c8', cloudA: 0.75, far: '#b9a3c4', stars: 0, night: 0, bloom: 0.5,
};
const clear: Sky = {
  sun: [-38, 46], sunCol: '#fff1da', sunK: 2.7, sky: '#a9cdf5', skyK: 0.78, gnd: '#d9a9b4', gndK: 0.36,
  fog: '#c3d7ef', fogSun: '#fff3dd', fogP: [0.0021, 0.004, 0.12, -6], zen: '#2f7fdc', mid: '#7db9f1', hor: '#d9ecfb', glow: '#fff6de', glowK: 0.6,
  shade: '#c07fab', body: '#f2b6cd', lit: '#fff6f8', thru: '#ffb0b4', thruK: 0.4,
  grassA: '#335e2a', grassB: '#93b85a', cloudLit: '#ffffff', cloudShade: '#a9c3e2', cloudA: 1, far: '#7fa3cf', stars: 0, night: 0, bloom: 0.32,
};
const noon: Sky = {
  sun: [34, 44], sunCol: '#fff0d2', sunK: 2.75, sky: '#bcd4f2', skyK: 0.72, gnd: '#b6b98a', gndK: 0.36,
  fog: '#d6dcec', fogSun: '#fff0d6', fogP: [0.0062, 0.007, 0.25, 0], zen: '#4f98e2', mid: '#a4cdf2', hor: '#e8f1f7', glow: '#fff3d6', glowK: 0.6,
  shade: '#b8729c', body: '#f2b4ca', lit: '#fff5f7', thru: '#ffab9f', thruK: 0.6,
  grassA: '#2f5a26', grassB: '#93b454', cloudLit: '#ffffff', cloudShade: '#b5c8e2', cloudA: 0.95, far: '#93afd2', stars: 0, night: 0, bloom: 0.36,
};
const gold: Sky = {
  sun: [-52, 23], sunCol: '#ffc887', sunK: 2.9, sky: '#b9bfe4', skyK: 0.56, gnd: '#c09c6c', gndK: 0.34,
  fog: '#ecc9bd', fogSun: '#ffd79c', fogP: [0.0072, 0.012, 0.26, 0], zen: '#6f9ddb', mid: '#d5c9dc', hor: '#ffdfb4', glow: '#ffd08a', glowK: 1,
  shade: '#ab6184', body: '#f0a9ba', lit: '#ffeee4', thru: '#ff8f6d', thruK: 0.95,
  grassA: '#3b5021', grassB: '#a9a84e', cloudLit: '#ffeeda', cloudShade: '#c79fb4', cloudA: 0.9, far: '#b795b0', stars: 0, night: 0, bloom: 0.48,
};
const sunset: Sky = {
  sun: [12, 7.5], sunCol: '#ff9b52', sunK: 2.7, sky: '#a58bc9', skyK: 0.5, gnd: '#b5704f', gndK: 0.3,
  fog: '#d994a0', fogSun: '#ffb56b', fogP: [0.0074, 0.011, 0.3, -0.4], zen: '#5a6bb3', mid: '#e99a92', hor: '#ffbf74', glow: '#ff9a4a', glowK: 1.5,
  shade: '#944c78', body: '#e591a6', lit: '#ffdcc6', thru: '#ff7a50', thruK: 1.05,
  grassA: '#3a4420', grassB: '#a98f45', cloudLit: '#ffc49b', cloudShade: '#a5668f', cloudA: 0.9, far: '#9a6f9c', stars: 0, night: 0.12, bloom: 0.62,
};
const dusk: Sky = {
  sun: [28, 5], sunCol: '#ff9db0', sunK: 0.85, sky: '#8f93dc', skyK: 0.72, gnd: '#75609a', gndK: 0.3,
  fog: '#7f7fc4', fogSun: '#f09ab4', fogP: [0.0078, 0.011, 0.3, 0], zen: '#26307c', mid: '#6c68be', hor: '#f79bb0', glow: '#ff8f9c', glowK: 0.8,
  shade: '#5b4a90', body: '#ab84bd', lit: '#f2c9de', thru: '#ff7fa0', thruK: 0.4,
  grassA: '#24343c', grassB: '#5f7a66', cloudLit: '#f3a3c2', cloudShade: '#5f4c9b', cloudA: 0.85, far: '#5a4f97', stars: 0.35, night: 0.62, bloom: 0.75,
};
const night: Sky = {
  sun: [-24, 38], sunCol: '#a9bfff', sunK: 0.72, sky: '#6276c8', skyK: 0.58, gnd: '#33366e', gndK: 0.26,
  fog: '#27376f', fogSun: '#5a74bd', fogP: [0.0082, 0.01, 0.3, 0], zen: '#080f33', mid: '#16245c', hor: '#34498e', glow: '#8ea6ff', glowK: 0.2,
  shade: '#332f72', body: '#7565ab', lit: '#c0b2e4', thru: '#8f7fd0', thruK: 0.12,
  grassA: '#101a2c', grassB: '#2d4250', cloudLit: '#6c7fc4', cloudShade: '#1c2a5e', cloudA: 0.5, far: '#22336f', stars: 1, night: 1, bloom: 0.95,
};
const dawn: Sky = {
  sun: [-13, 8.5], sunCol: '#ffbe8d', sunK: 2.4, sky: '#c3b2e4', skyK: 0.66, gnd: '#c08a8a', gndK: 0.32,
  fog: '#f0b9bd', fogSun: '#ffd9a6', fogP: [0.0032, 0.007, 0.13, -10], zen: '#7f9ad8', mid: '#f3b3bf', hor: '#ffd9a8', glow: '#ffc98a', glowK: 1.35,
  shade: '#a55f90', body: '#efa6be', lit: '#ffeae4', thru: '#ff9276', thruK: 0.95,
  grassA: '#3c4f20', grassB: '#b5b750', cloudLit: '#ffe0cb', cloudShade: '#d08fae', cloudA: 0.95, far: '#c08db0', stars: 0, night: 0, bloom: 0.55,
};
export const DAY = [morning, clear, noon, gold, sunset, dusk, night, dawn];

const lin = (h: string) => new THREE.Color(h);
const baked = DAY.map((d) => ({
  ...d, col: Object.fromEntries(Object.entries(d).filter(([, v]) => typeof v === 'string').map(([k, v]) => [k, lin(v as string)])) as Record<string, THREE.Color>,
  dir: (() => { const [a, e] = d.sun.map(THREE.MathUtils.degToRad); return new THREE.Vector3(Math.sin(a) * Math.cos(e), Math.sin(e), -Math.cos(a) * Math.cos(e)); })(),
}));

const v3 = () => ({ value: new THREE.Vector3() }), c3 = () => ({ value: new THREE.Color() }), f1 = (value = 0) => ({ value });

export const createEnv = () => {
  const u = {
    uTime: f1(), uGust: f1(), uShadowAmt: f1(), uShadowMat: { value: new THREE.Matrix4() }, uShadowMap: { value: null as THREE.Texture | null },
    uSunDir: v3(), uSunCol: c3(), uSkyAmb: c3(), uGndAmb: c3(), uFogCol: c3(), uFogSun: c3(), uFogP: { value: new THREE.Vector4() },
    uZen: c3(), uMid: c3(), uHor: c3(), uGlow: c3(), uGlowK: f1(),
    uFolShade: c3(), uFolBody: c3(), uFolLit: c3(), uFolThru: c3(), uFolThruK: f1(),
    uGrassA: c3(), uGrassB: c3(), uCloudLit: c3(), uCloudShade: c3(), uCloudA: f1(), uFarCol: c3(), uStars: f1(), uNight: f1(), uBloom: f1(),
    uLampP: { value: Array.from({ length: LAMPS }, () => new THREE.Vector4(0, 0, 0, 0)) }, uLampC: { value: Array.from({ length: LAMPS }, () => new THREE.Color(0, 0, 0)) },
    uPointer: { value: new THREE.Vector4() }, uPointerV: v3(),
  };
  /** t runs 0 (morning) to 7 (next dawn). */
  const set = (t: number) => {
    const i = Math.min(baked.length - 2, Math.max(0, Math.floor(t))), k = Math.min(1, Math.max(0, t - i)), a = baked[i], b = baked[i + 1];
    const n = (x: number, y: number) => x + (y - x) * k, col = (o: { value: THREE.Color }, key: string, m = 1) => o.value.lerpColors(a.col[key], b.col[key], k).multiplyScalar(m);
    u.uSunDir.value.lerpVectors(a.dir, b.dir, k).normalize();
    col(u.uSunCol, 'sunCol', n(a.sunK, b.sunK)); col(u.uSkyAmb, 'sky', n(a.skyK, b.skyK)); col(u.uGndAmb, 'gnd', n(a.gndK, b.gndK));
    col(u.uFogCol, 'fog'); col(u.uFogSun, 'fogSun'); u.uFogP.value.set(...(a.fogP.map((v, j) => n(v, b.fogP[j])) as [number, number, number, number]));
    col(u.uZen, 'zen'); col(u.uMid, 'mid'); col(u.uHor, 'hor'); col(u.uGlow, 'glow'); u.uGlowK.value = n(a.glowK, b.glowK);
    col(u.uFolShade, 'shade'); col(u.uFolBody, 'body'); col(u.uFolLit, 'lit'); col(u.uFolThru, 'thru'); u.uFolThruK.value = n(a.thruK, b.thruK);
    col(u.uGrassA, 'grassA'); col(u.uGrassB, 'grassB'); col(u.uCloudLit, 'cloudLit'); col(u.uCloudShade, 'cloudShade'); u.uCloudA.value = n(a.cloudA, b.cloudA);
    col(u.uFarCol, 'far'); u.uStars.value = n(a.stars, b.stars); u.uNight.value = n(a.night, b.night); u.uBloom.value = n(a.bloom, b.bloom);
  };
  set(0);
  return { u, set, sunFor: (t: number) => baked[Math.round(Math.min(baked.length - 1, Math.max(0, t)))].dir };
};
export type Env = ReturnType<typeof createEnv>;
export type Uniforms = Record<string, THREE.IUniform>;
