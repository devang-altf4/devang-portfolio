import * as THREE from 'three';
import { COMMON, FOG, LIGHT, OUTPUT } from './glsl';
import type { Uniforms } from './env';
import { D, FIELD, heightAt, W, X0, Z0 } from './land';
import { rng } from './rng';

const GROUND_V = /* glsl */ `varying vec3 vW, vN; void main(){ vW = position; vN = normal; gl_Position = projectionMatrix * viewMatrix * vec4(position, 1.); }`;
const GROUND_F = /* glsl */ `
uniform sampler2D uGrass, uPath, uCarpet; uniform vec3 uGrassA, uGrassB, uFolBody, uFolLit; uniform float uNight; varying vec3 vW, vN;
void main(){
  vec4 f = field(vW.xz); float n1 = vnoise(vW.xz * 1.7), n2 = vnoise(vW.xz * .31 + 9.), n3 = vnoise(vW.xz * 6.3);
  vec3 g = texture2D(uGrass, vW.xz * .31).rgb; float gl = dot(g, vec3(.3, .6, .1));
  vec3 p = texture2D(uPath, vW.xz * .27).rgb, k = texture2D(uCarpet, vW.xz * .62).rgb;
  vec3 grass = mix(uGrassA, uGrassB, clamp((gl - .1) * 1.5 + (n2 - .5) * .35, 0., 1.)) * mix(.7, 1.02, n1);
  float edge = f.y + (n1 - .5) * .7 + (n3 - .5) * .22, path = 1. - smoothstep(1.02, 1.34, edge);
  vec3 c = mix(grass * .78, p * vec3(.66, .56, .52), path);
  float wet = smoothstep(-.02, -.34, vW.y) * step(0., vW.x); c = mix(c, vec3(.075, .07, .055), wet);
  float drift = f.z * (.34 + .5 * smoothstep(1.9, .9, abs(f.y - 1.25))) + (n1 - .5) * .75 + (n3 - .5) * .5 + (n2 - .5) * .5;
  float petals = smoothstep(.42, .95, drift + (dot(k, vec3(.33)) - .55) * .9) * (1. - wet) * .8;
  c = mix(c, k * vec3(1.02, .93, .97), petals);
  vec3 n = normalize(vN + vec3(n3 - .5, 0., n1 - .5) * .25); float sh = sunShadow(vW + vec3(0., .05, 0.));
  float ao = 1. - f.w * .55;
  vec3 v = normalize(cameraPosition - vW); float back = pow(max(dot(-v, uSunDir), 0.), 4.);
  vec3 col = c * (uSunCol * max(dot(n, uSunDir) * .8 + .2, 0.) * sh + (uSkyAmb * .92 + uGndAmb * .12) * ao + lamps(vW, n, .2));
  col += c * uSunCol * back * sh * .35;
  gl_FragColor = finish(applyFog(col, vW), 1.);
}`;

const GRASS_V = /* glsl */ `
attribute vec2 aB; attribute vec4 aI; attribute vec2 aJ; uniform vec3 uGrassA, uGrassB, uFolBody; uniform float uRange, uTile; varying vec3 vC, vW; varying float vT, vSh, vBack;
void main(){
  vec2 org = modelMatrix[3].xz; float th = floor(hash2(org * .173 + 3.) * 4.) * 1.5707963; vec2 q = mat2(cos(th), sin(th), -sin(th), cos(th)) * aI.xy;
  vec2 xz = org + q; vec4 f = field(xz); float d = distance(cameraPosition.xz, xz);
  float n1 = vnoise(xz * 1.7), n2 = vnoise(xz * .31 + 9.);
  float keep = clamp(1.25 - d / uRange, 0., 1.); float on = smoothstep(1.12, 1.75, f.y + (n1 - .5) * .7) * smoothstep(-.2, -.02, f.x + step(xz.x, 0.) * 10.) * (1. - f.w * .5) * smoothstep(keep, keep * .75, aJ.x);
  float h = aI.w * mix(.55, 1.25, n2) * mix(.45, 1., smoothstep(1.2, 3.2, f.y)) * on, w = (.0075 + .0035 * aJ.y) * (1. + d * .085) * step(.02, on);
  float a = aI.z, g = windAt(xz), t = aB.y; vec2 dir = vec2(cos(a), sin(a)), side = vec2(-dir.y, dir.x);
  float bend = (.22 + .5 * aJ.y) * t * t + (g * .9 + .12 * sin(uTime * 2.6 + a * 9. + xz.x)) * t * t * .75;
  vec3 wp = vec3(xz.x, f.x - .02, xz.y); vec2 lean = normalize(dir + vec2(.8, .45) * g * 1.4);
  wp.xz += lean * bend * h; wp.y += h * t * (1. - bend * .28);
  vec3 rt = normalize(vec3(side.x, 0., side.y) + vec3(viewMatrix[0][0], 0., viewMatrix[2][0]) * .8 * sign(dot(side, vec2(viewMatrix[0][0], viewMatrix[2][0])) + .0001));
  wp += rt * aB.x * w * (1. - t * .85);
  vW = wp; vT = t; vSh = sunShadow(vec3(xz.x, f.x + h * .6, xz.y));
  vC = mix(uGrassA * .8, uGrassB, clamp(t * .82 + (n2 - .5) * .35 + (aJ.y - .5) * .28, 0., 1.)) * mix(.8, 1.12, n1) * (1. - f.w * .45);
  vec3 v = normalize(cameraPosition - wp); vBack = pow(max(dot(-v, uSunDir), 0.), 3.) * t;
  gl_Position = projectionMatrix * viewMatrix * vec4(wp, 1.);
}`;
const GRASS_F = /* glsl */ `
varying vec3 vC, vW; varying float vT, vSh, vBack;
void main(){
  vec3 n = normalize(vec3(0., 1., 0.) + uSunDir * .35); float ao = mix(.38, 1., vT);
  vec3 c = vC * (uSunCol * (max(uSunDir.y, 0.) * .55 + .4) * vSh + uSkyAmb * ao + lamps(vW, n, .4) * ao) + vC * uSunCol * vBack * vSh * 1.5;
  gl_FragColor = finish(applyFog(c, vW), 1.);
}`;

const FLAT_V = /* glsl */ `
attribute vec2 aCorner; attribute vec4 aI, aJ; uniform float uRange; varying vec2 vUv; varying vec3 vW; varying float vSh, vK;
void main(){
  vec2 org = modelMatrix[3].xz; vec2 xz = org + aI.xy; vec4 f = field(xz); float d = distance(cameraPosition.xz, xz), n1 = vnoise(xz * 1.7), n2 = vnoise(xz * .31 + 9.);
  float want = f.z * (.42 + .55 * smoothstep(2.6, .8, abs(f.y - 1.1))) + (n1 - .5) * .5 + (n2 - .5) * .4;
  float on = step(aJ.x, want) * smoothstep(uRange, uRange * .7, d) * smoothstep(-.18, 0., f.x + step(xz.x, 0.) * 10.);
  float s = (.03 + .022 * aI.w) * on, lift = .012 + smoothstep(1.2, 1.9, f.y) * .07 * aJ.y;
  float c0 = cos(aI.z), s0 = sin(aI.z); vec2 q = mat2(c0, s0, -s0, c0) * aCorner * s; vec3 tilt = vec3(aJ.z - .5, 0., aJ.w - .5) * .9;
  vec3 wp = vec3(xz.x + q.x, f.x + lift + dot(tilt.xz, q), xz.y + q.y);
  float cell = floor(aJ.y * 15.99); vUv = (aCorner * .46 + .5 + vec2(mod(cell, 4.), floor(cell / 4.))) * .25; vW = wp; vSh = sunShadow(wp + vec3(0., .08, 0.)); vK = aJ.w;
  gl_Position = projectionMatrix * viewMatrix * vec4(wp, 1.);
}`;
const FLAT_F = /* glsl */ `
uniform sampler2D uMap; varying vec2 vUv; varying vec3 vW; varying float vSh, vK;
void main(){
  vec4 t = texture2D(uMap, vUv); float a = clamp((t.a - .5) / max(fwidth(t.a), .0001) + .5, 0., 1.); if (a < .1) discard;
  vec3 v = normalize(cameraPosition - vW); float back = pow(max(dot(-v, uSunDir), 0.), 3.);
  vec3 c = t.rgb * mix(vec3(1.), vec3(1., .9, .94), vK) * (uSunCol * (max(uSunDir.y, 0.) * .7 + .3 + back * .8) * vSh * .8 + uSkyAmb * .95 + lamps(vW, vec3(0., 1., 0.), .5));
  gl_FragColor = finish(applyFog(c, vW), a);
}`;

export const createGround = (shared: Uniforms, field: THREE.Texture, tex: Record<'grass' | 'path' | 'carpet' | 'petals', THREE.Texture>, q: { blades: number; range: number; flats: number; a2c: boolean; defines: Record<string, string | number> }) => {
  const group = new THREE.Group(), uField = { value: field }, r = rng(5);
  // terrain
  const nx = 128, nz = 307, pos = new Float32Array(nx * nz * 3), idx: number[] = [];
  for (let j = 0; j < nz; j++) for (let i = 0; i < nx; i++) { const x = X0 + (i / (nx - 1)) * W, z = Z0 + (j / (nz - 1)) * D; pos.set([x, heightAt(x, z), z], (j * nx + i) * 3); if (i < nx - 1 && j < nz - 1) { const a = j * nx + i; idx.push(a, a + nx, a + 1, a + 1, a + nx, a + nx + 1); } }
  const tg = new THREE.BufferGeometry(); tg.setAttribute('position', new THREE.BufferAttribute(pos, 3)); tg.setIndex(idx); tg.computeVertexNormals();
  const land = new THREE.Mesh(tg, new THREE.ShaderMaterial({ uniforms: { ...shared, uField, uGrass: { value: tex.grass }, uPath: { value: tex.path }, uCarpet: { value: tex.carpet } }, vertexShader: GROUND_V, fragmentShader: COMMON + LIGHT + FOG + OUTPUT + FIELD + GROUND_F, defines: q.defines }));
  land.renderOrder = 3; land.frustumCulled = false; group.add(land);

  // grass and fallen petals live in tiles that follow the camera
  const tiles = (geo: THREE.InstancedBufferGeometry, mat: THREE.Material, size: number, range: number, order: number) => {
    const n = Math.ceil(range / size) + 1, list: THREE.Mesh[] = [];
    for (let j = -n; j <= n; j++) for (let i = -n; i <= n; i++) { if (Math.hypot(i, j) * size > range + size) continue; const m = new THREE.Mesh(geo, mat); m.renderOrder = order; m.matrixAutoUpdate = false; m.userData.at = [i, j]; m.frustumCulled = false; list.push(m); group.add(m); }
    const f = new THREE.Frustum(), pm = new THREE.Matrix4(), s = new THREE.Sphere(new THREE.Vector3(), size * 0.86);
    return (cam: THREE.PerspectiveCamera) => {
      const cx = Math.round(cam.position.x / size), cz = Math.round(cam.position.z / size); f.setFromProjectionMatrix(pm.multiplyMatrices(cam.projectionMatrix, cam.matrixWorldInverse));
      const high = cam.position.y - heightAt(cam.position.x, cam.position.z) > range * 0.6;
      for (const m of list) { const [i, j] = m.userData.at as [number, number], x = (cx + i) * size, z = (cz + j) * size, y = heightAt(x, z); s.center.set(x, y, z); m.visible = !high && f.intersectsSphere(s); if (m.visible) { m.matrixWorld.makeTranslation(x, 0, z); m.matrix.copy(m.matrixWorld); } }
    };
  };
  const TILE = 5, bg = new THREE.InstancedBufferGeometry(), I = new Float32Array(q.blades * 4), J = new Float32Array(q.blades * 2);
  bg.setAttribute('position', new THREE.Float32BufferAttribute(new Float32Array(15), 3)); bg.setAttribute('aB', new THREE.Float32BufferAttribute([-1, 0, 1, 0, -1, 0.5, 1, 0.5, 0, 1], 2)); bg.setIndex([0, 1, 2, 1, 3, 2, 2, 3, 4]);
  for (let i = 0; i < q.blades; i++) { const cx = r(), cz = r(); I.set([(cx - 0.5) * TILE, (cz - 0.5) * TILE, r() * 6.28, 0.1 + r() * r() * 0.17], i * 4); J.set([i / q.blades, r()], i * 2); }
  bg.setAttribute('aI', new THREE.InstancedBufferAttribute(I, 4)); bg.setAttribute('aJ', new THREE.InstancedBufferAttribute(J, 2)); bg.instanceCount = q.blades;
  const grass = tiles(bg, new THREE.ShaderMaterial({ uniforms: { ...shared, uField, uRange: { value: q.range }, uTile: { value: TILE } }, vertexShader: COMMON + LIGHT + FIELD + GRASS_V, fragmentShader: COMMON + LIGHT + FOG + OUTPUT + GRASS_F, side: THREE.DoubleSide, defines: q.defines }), TILE, q.range, 2.5);

  const fg = new THREE.InstancedBufferGeometry(), FT = 4, A = new Float32Array(q.flats * 4), Bf = new Float32Array(q.flats * 4);
  fg.setAttribute('position', new THREE.Float32BufferAttribute(new Float32Array(12), 3)); fg.setAttribute('aCorner', new THREE.Float32BufferAttribute([-1, -1, 1, -1, 1, 1, -1, 1], 2)); fg.setIndex([0, 2, 1, 0, 3, 2]);
  for (let i = 0; i < q.flats; i++) { A.set([(r() - 0.5) * FT, (r() - 0.5) * FT, r() * 6.28, r()], i * 4); Bf.set([r(), r(), r(), r()], i * 4); }
  fg.setAttribute('aI', new THREE.InstancedBufferAttribute(A, 4)); fg.setAttribute('aJ', new THREE.InstancedBufferAttribute(Bf, 4)); fg.instanceCount = q.flats;
  const fr = Math.min(15, q.range * 0.7), flats = tiles(fg, new THREE.ShaderMaterial({ uniforms: { ...shared, uField, uMap: { value: tex.petals }, uRange: { value: fr } }, vertexShader: COMMON + LIGHT + FIELD + FLAT_V, fragmentShader: COMMON + LIGHT + FOG + OUTPUT + FLAT_F, side: THREE.DoubleSide, alphaToCoverage: q.a2c, defines: q.defines }), FT, fr, 4);
  return { group, land, update(cam: THREE.PerspectiveCamera) { grass(cam); flats(cam); } };
};
