import * as THREE from 'three';
import { COMMON, FOG, LIGHT, OUTPUT } from './glsl';
import type { Uniforms } from './env';

/** Blossom sprays close to the lens. They sway, and are softened by reading a smaller copy of the picture. */
const V = /* glsl */ `varying vec2 vUv; varying vec3 vW; uniform float uSway; void main(){ vUv = uv; vec3 p = position; float g = uv.x; vec4 w = modelMatrix * vec4(p, 1.); w.y += sin(uTime * .9 + uSway) * .02 * g + (windAt(w.xz) - .4) * .1 * g; w.x += cos(uTime * .7 + uSway * 2.) * .012 * g; vW = w.xyz; gl_Position = projectionMatrix * viewMatrix * w; }`;
const F = /* glsl */ `
uniform sampler2D uMap; uniform float uSoft, uFadeB; uniform vec3 uFolThru, uFolShade; uniform float uFolThruK; varying vec2 vUv; varying vec3 vW;
void main(){
  vec4 t = vec4(0.); float k = 0.; vec2 px = uSoft / vec2(textureSize(uMap, 0)) * exp2(1.);
  for (int i = 0; i < 9; i++) { float a = float(i) * 2.399, r = sqrt(float(i) / 9.); vec4 s = textureLod(uMap, vUv + vec2(cos(a), sin(a)) * r * px * 2.2, log2(1. + uSoft * .8)); t += vec4(s.rgb * s.a, s.a); k += 1.; }
  t /= k; vec3 alb = t.rgb / max(t.a, .001); vec3 v = normalize(cameraPosition - vW); float back = pow(max(dot(-v, uSunDir), 0.), 2.), l = dot(alb, vec3(.33));
  vec3 c = alb * (uSkyAmb * 1.12 + uGndAmb * .4 + uSunCol * (.12 + .26 * smoothstep(.35, .8, l))) + alb * uFolThru * uSunCol * back * uFolThruK * smoothstep(.35, .8, l) * .7 + alb * lamps(vW, normalize(v + vec3(0., -.4, 0.)), .9);
  gl_FragColor = finish(c, t.a * uFadeB);
}`;
export type Spray = { p: [number, number, number]; s: number; r?: [number, number, number]; soft: number; map: 1 | 2; flip?: boolean };
export const createBranches = (shared: Uniforms, maps: [THREE.Texture, THREE.Texture], defines: Record<string, string | number>) => {
  const group = new THREE.Group(), geo = new THREE.PlaneGeometry(1, 1, 8, 4);
  const add = (b: Spray, parent: THREE.Object3D = group) => {
    const map = maps[b.map - 1], img = map.image as { width: number; height: number };
    const m = new THREE.Mesh(geo, new THREE.ShaderMaterial({ uniforms: { ...shared, uMap: { value: map }, uSoft: { value: b.soft }, uSway: { value: b.p[0] * 3 + b.p[2] }, uFadeB: { value: 1 } }, vertexShader: COMMON + V, fragmentShader: COMMON + LIGHT + FOG + OUTPUT + F, transparent: true, depthWrite: false, side: THREE.DoubleSide, defines }));
    m.position.set(...b.p); m.rotation.set(...(b.r ?? [0, 0, 0])); m.scale.set(b.s * (b.flip ? -1 : 1), (b.s * img.height) / img.width, 1); m.renderOrder = 22; parent.add(m); return m;
  };
  return { group, add };
};
