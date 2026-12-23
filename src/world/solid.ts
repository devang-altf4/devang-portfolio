import * as THREE from 'three';
import { COMMON, FOG, LIGHT, OUTPUT } from './glsl';
import type { Uniforms } from './env';
import { depthMat } from './paper';
import { rng } from './rng';

/** Wood, stone and anything else that is simply there. Texture is projected from the sides, so no unwrapping. */
const V = /* glsl */ `varying vec3 vW, vN, vL, vM; void main(){ vL = position; vM = normal; vec4 w = modelMatrix * vec4(position, 1.); vW = w.xyz; vN = normalize(mat3(modelMatrix) * normal); gl_Position = projectionMatrix * viewMatrix * w; }`;
const F = /* glsl */ `
uniform sampler2D uMap; uniform vec3 uTint; uniform float uScale, uMoss; varying vec3 vW, vN, vL, vM;
void main(){
  vec3 b = pow(abs(normalize(vM)), vec3(4.)); b /= b.x + b.y + b.z; vec3 q = vL * uScale;
  vec3 t = texture2D(uMap, q.zy).rgb * b.x + texture2D(uMap, q.xz).rgb * b.y + texture2D(uMap, q.xy).rgb * b.z;
  vec3 n = normalize(vN), alb = t * uTint; float l = dot(t, vec3(.33));
  float moss = uMoss * smoothstep(.45, .85, n.y * .7 + vnoise(vW.xz * 2.1 + vW.y) * .6); alb = mix(alb, vec3(.12, .165, .04) * (.5 + l * 1.6), moss * .85);
  float sh = sunShadow(vW + n * .1), ndl = max(dot(n, uSunDir), 0.);
  gl_FragColor = finish(applyFog(alb * (uSunCol * ndl * sh + mix(uGndAmb, uSkyAmb, n.y * .5 + .5) + lamps(vW, n, .2)), vW), 1.);
}`;
export const solid = (shared: Uniforms, map: THREE.Texture, o: { tint?: string; scale?: number; moss?: number; defines: Record<string, string | number> }) => {
  const m = new THREE.ShaderMaterial({ uniforms: { ...shared, uMap: { value: map }, uTint: { value: new THREE.Color(o.tint ?? '#ffffff') }, uScale: { value: o.scale ?? 1 }, uMoss: { value: o.moss ?? 0 } }, vertexShader: V, fragmentShader: COMMON + LIGHT + FOG + OUTPUT + F, defines: o.defines });
  return m;
};
const dm = depthMat();
export const put = (g: THREE.BufferGeometry, m: THREE.Material, shadow = true) => { const o = new THREE.Mesh(g, m); o.renderOrder = 1; if (shadow) o.userData.shadow = dm; return o; };

/** Several boxes in one mesh: [x, y, z, width, height, depth] */
export const boxes = (list: [number, number, number, number, number, number][]) => {
  const pos: number[] = [], nor: number[] = [], idx: number[] = [];
  for (const [x, y, z, w, h, d] of list) { const b = new THREE.BoxGeometry(w, h, d), p = b.attributes.position, n = b.attributes.normal, o = pos.length / 3; for (let i = 0; i < p.count; i++) { pos.push(p.getX(i) + x, p.getY(i) + y, p.getZ(i) + z); nor.push(n.getX(i), n.getY(i), n.getZ(i)); } for (const i of b.index!.array) idx.push(i + o); b.dispose(); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3)); g.setIndex(idx); return g;
};
export const rock = (seed: number, flat = 0.62) => {
  const r = rng(seed), g = new THREE.IcosahedronGeometry(1, 4), p = g.attributes.position, v = new THREE.Vector3(), dirs = Array.from({ length: 11 }, () => new THREE.Vector3(r() - 0.5, r() - 0.5, r() - 0.5).normalize()), cut = dirs.map(() => 0.62 + r() * 0.3);
  for (let i = 0; i < p.count; i++) { v.fromBufferAttribute(p, i).normalize(); let m = 1; dirs.forEach((d, k) => { const c = v.dot(d); if (c > 0.02) m = Math.min(m, cut[k] / c); }); m = m * 0.86 + 0.14 * (1 + 0.1 * Math.sin(v.x * 9 + seed) * Math.sin(v.y * 7) * Math.sin(v.z * 8)); p.setXYZ(i, v.x * m, v.y * m * flat, v.z * m * 0.86); }
  g.computeVertexNormals(); return g;
};
