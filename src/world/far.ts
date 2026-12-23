import * as THREE from 'three';
import { COMMON, FOG, LIGHT, OUTPUT } from './glsl';
import type { Uniforms } from './env';
import { heightAt } from './land';
import { mix, noise2, rng, smooth } from './rng';

/** Everything past the edge of the walk: hills covered in blossom, all the way to the mountains. */
export const farHeight = (x: number, z: number) => {
  const d = Math.hypot(x, z + 150), out = smooth(70, 150, Math.abs(x)) + smooth(-300, -380, z) + smooth(20, 90, z);
  return -1.5 - 31 * smooth(-290, -372, z) * (1 - smooth(120, 300, Math.abs(x)) * 0.45) + (noise2(x * 0.011 + 3, z * 0.011) * 26 - 7) * Math.min(1, out) * smooth(60, 240, d) + smooth(260, 620, d) * 30;
};
const V = /* glsl */ `
attribute vec2 aCorner; attribute vec4 iPos, iVar; varying vec2 vUv; varying vec3 vW, vR; varying float vHue;
void main(){ vec3 c = iPos.xyz; vec3 to = cameraPosition - c; vR = normalize(vec3(to.z, 0., -to.x)); float s = iPos.w * 8.; vec2 q = aCorner; q.x *= iVar.y;
  vec3 up = normalize(vec3(0., 1., 0.) + normalize(vec3(to.x, 0., to.z)) * -clamp(to.y / length(to), -.2, .85) * .9);
  vec3 wp = c + vec3(0., iPos.w * 4.6, 0.) + vR * q.x * s + up * q.y * s; float cell = iVar.x; vUv = (aCorner * .49 + .5 + vec2(mod(cell, 2.), floor(cell / 2.))) * .5; vHue = iVar.z; vW = wp; gl_Position = projectionMatrix * viewMatrix * vec4(wp, 1.); }`;
const F = /* glsl */ `
uniform sampler2D uMap; uniform vec3 uFolShade, uFolBody, uFolLit, uFolThru; uniform float uFolThruK; varying vec2 vUv; varying vec3 vW, vR; varying float vHue;
void main(){
  vec4 t = texture2D(uMap, vUv); float a = clamp((t.a - .42) / max(fwidth(t.a), .0001) + .5, 0., 1.); if (a < .08) discard; vec3 g = t.rgb / max(t.a, .01);
  vec2 m = g.xy * 2. - 1.; vec3 f = normalize(cross(vR, vec3(0., 1., 0.))), n = normalize(vR * m.x + vec3(0., 1., 0.) * (m.y + .25) + f * sqrt(max(0., 1. - dot(m, m))) * .8);
  float lit = pow(dot(n, uSunDir) * .5 + .5, 1.1) * mix(.45, 1.1, g.b) * .85 + (n.y * .5 + .5) * .3 * g.b;
  vec3 c = mix(uFolShade * .82, uFolBody, smoothstep(.1, .5, lit)); c = mix(c, uFolLit, smoothstep(.46, .92, lit)); c *= mix(.93, 1.07, vHue); c = mix(vec3(.12, .09, .1) * (uSkyAmb + .1), c, smoothstep(.02, .16, g.b));
  vec3 v = normalize(cameraPosition - vW); c += uFolThru * uFolThruK * pow(max(dot(-v, uSunDir), 0.), 4.) * g.b * .5;
  gl_FragColor = finish(applyFog(c, vW), a);
}`;
const LAND_F = /* glsl */ `varying vec3 vW, vN; uniform vec3 uGrassA, uGrassB, uFolShade; void main(){ float n = vnoise(vW.xz * .09), k = vnoise(vW.xz * .4); vec3 c = mix(uGrassA, uGrassB, n * .5) * .6; c = mix(c, uFolShade * .6, smoothstep(.3, .7, k) * .6); vec3 l = uSunCol * max(dot(normalize(vN), uSunDir), 0.) * .5 + uSkyAmb; gl_FragColor = finish(applyFog(c * l, vW), 1.); }`;

export const createFar = (shared: Uniforms, map: THREE.Texture, count: number, defines: Record<string, string | number>) => {
  const group = new THREE.Group(), r = rng(404), P = new Float32Array(count * 4), Q = new Float32Array(count * 4); let n = 0;
  const pts: { x: number; z: number; s: number }[] = [];
  for (let i = 0; i < count * 6 && n < count; i++) {
    const a = r() * Math.PI * 2, d = 70 + Math.pow(r(), 0.72) * 430, x = Math.sin(a) * d, z = -150 + Math.cos(a) * d;
    if (Math.abs(x) < 80 && z > -338 && z < 40) continue;
    const s = 0.95 + r() * 0.55 + smooth(150, 480, d) * 0.7; P.set([x, farHeight(x, z) - 0.6, z, s], n * 4); Q.set([Math.floor(r() * 4), r() < 0.5 ? -1 : 1, r(), 0], n * 4); pts.push({ x, z, s }); n++;
  }
  const g = new THREE.InstancedBufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(new Float32Array(12), 3)); g.setAttribute('aCorner', new THREE.Float32BufferAttribute([-1, -1, 1, -1, 1, 1, -1, 1], 2)); g.setIndex([0, 1, 2, 0, 2, 3]);
  g.setAttribute('iPos', new THREE.InstancedBufferAttribute(P, 4)); g.setAttribute('iVar', new THREE.InstancedBufferAttribute(Q, 4)); g.instanceCount = n;
  const trees = new THREE.Mesh(g, new THREE.ShaderMaterial({ uniforms: { ...shared, uMap: { value: map } }, vertexShader: COMMON + V, fragmentShader: COMMON + LIGHT + FOG + OUTPUT + F, side: THREE.DoubleSide, alphaToCoverage: true, defines })); trees.frustumCulled = false; trees.renderOrder = 6;
  const N = 84, pos: number[] = [], idx: number[] = []; // a coarse sheet of hills with a hole where the walk is
  for (let j = 0; j <= N; j++) for (let i = 0; i <= N; i++) { const u = (i / N) * 2 - 1, v = (j / N) * 2 - 1, x = Math.sign(u) * Math.pow(Math.abs(u), 1.5) * 620, z = -150 + Math.sign(v) * Math.pow(Math.abs(v), 1.5) * 620; const inside = Math.abs(x) < 78 && z > -337 && z < 41; pos.push(x, inside ? Math.min(heightAt(x, z) - 5, farHeight(x, z) - 5) : mix(farHeight(x, z), farHeight(x, z) - 0.8, 0.5), z); if (i < N && j < N) { const a = j * (N + 1) + i; idx.push(a, a + N + 1, a + 1, a + 1, a + N + 1, a + N + 2); } }
  const lg = new THREE.BufferGeometry(); lg.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); lg.setIndex(idx); lg.computeVertexNormals();
  const land = new THREE.Mesh(lg, new THREE.ShaderMaterial({ uniforms: shared, vertexShader: 'varying vec3 vW, vN; void main(){ vW = position; vN = normal; gl_Position = projectionMatrix * viewMatrix * vec4(position, 1.); }', fragmentShader: COMMON + FOG + OUTPUT + LAND_F, defines })); land.frustumCulled = false; land.renderOrder = 7;
  group.add(land, trees); return { group, trees };
};
