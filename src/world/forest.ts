import * as THREE from 'three';
import { COMMON, FOG, LIGHT, OUTPUT } from './glsl';
import type { Uniforms } from './env';
import { cardGeometry, growTree } from './tree';
import { heightAt, inPond, pathDist, POND, walk } from './land';
import { rng, smooth } from './rng';

export type Plant = { x: number; y: number; z: number; s: number; rot: number; kind: number; hue: number };

/** Clearings: nothing grows here, so the things on show have air around them. x, z, radius */
export const CLEAR: [number, number, number][] = [[0, 10, 9], [0, 0, 12], [0, -9, 16], [-10, -17, 9], [10, -17, 9], [15, -74, 11], [-7, -104, 9], [POND.x, POND.z, 19], [25, -166, 9], [28, -181, 10], [32, -198, 11], [36, -217, 13], [41, -240, 15], [46, -266, 17], [52, -296, 19], [4, -176, 9], [-4, -184, 9], [-10, -193, 9], [-14, -204, 9], [-16.5, -216, 8], [-20, -226, 7], [0, -290, 16], [0, -304, 26], [0, -330, 40]];

export const plantForest = (): Plant[] => {
  const r = rng(11), out: Plant[] = [], add = (x: number, z: number, s: number, kind = Math.floor(r() * 5), rot = r() * 6.28) => out.push({ x, z, y: heightAt(x, z) - 0.05, s, rot, kind, hue: r() });
  // the avenue: two rows that meet overhead
  add(-8.3, -0.6, 1.62, 0, 0.6); add(8.6, -1.2, 1.66, 1, 2.2); add(-9.5, 11, 1.5, 2); add(9.8, 12, 1.5, 3); add(-19.5, -11, 1.4, 3); add(20, -12, 1.4, 4); add(-8.6, -285.5, 2.15, 2, 1.2); add(12.5, -281, 1.5, 0);
  const free = (x: number, z: number, gap: number) => pathDist(x, z) > gap && !inPond(x, z, 1.22) && CLEAR.every(([cx, cz, cr]) => Math.hypot(x - cx, z - cz) > cr) && out.every((t) => Math.hypot(t.x - x, t.z - z) > 4.7 + 1.1 * (t.s - 1));
  for (let i = 2; i < 40; i++) {
    const t = i / 40, p = walk.getPointAt(t), d = walk.getTangentAt(t);
    for (const side of [-1, 1]) { const off = 6 + r() * 1.7, x = p.x + d.z * off * side + (r() - 0.5) * 2, z = p.z - d.x * off * side + (r() - 0.5) * 3; if (free(x, z, 4.4)) add(x, z, 0.94 + r() * 0.26); }
  }
  for (let i = 0; i < 9000 && out.length < 760; i++) {
    const x = (r() * 2 - 1) * 76, z = 34 - r() * 366, d = pathDist(x, z);
    if (r() > 1.15 - d / 74 || !free(x, z, 6)) continue;
    add(x, z, 0.82 + r() * 0.42);
  }
  return out;
};

const LOD = [1, 0.42, 0.13];
const FOLIAGE_V = /* glsl */ `
attribute vec2 aCorner; attribute vec4 aData; attribute vec4 iPos, iVar;
uniform float uDetail, uNearKeep; uniform vec3 uEye;
varying vec2 vUv, vCn; varying vec3 vW, vN; varying vec4 vFog; varying float vAo, vHue, vSh, vCell, vBack;
void main(){
  float c = cos(iVar.x), s = sin(iVar.x); mat3 R = mat3(c, 0, -s, 0, 1, 0, s, 0, c);
  vec3 wp = iPos.xyz + R * position * iPos.w;
  float g = windAt(wp.xz), ph = aData.z * 7. + iVar.y * 20.;
  float high = clamp(position.y * .16, 0., 1.);
  wp.xz += vec2(.13, .07) * (g - .35) * high * 2.2; wp += vec3(sin(uTime * 1.7 + ph), cos(uTime * 1.3 + ph * 1.7), sin(uTime * 1.5 + ph * .6)) * (.012 + .03 * g) * high;
  float dist = distance(uEye, wp);
  // fewer, larger cards with distance: the canopy keeps its volume and the change is never visible
  float keep = clamp(uNearKeep * 21. / max(dist, 21. * uNearKeep), .05, 1.) ; keep = mix(keep, keep * keep, .25);
#ifdef SHADOW
  keep = min(keep, .42); // shadows are blurred anyway
#endif
  float size = aData.x * iPos.w * uDetail * pow(keep, -.42) * smoothstep(keep, keep * .82, aData.y);
  size *= smoothstep(.5, 1.7, dist);
  float rot = aData.z + sin(uTime * 1.1 + ph) * .1 * (g + .3); vec2 k = vec2(cos(rot), sin(rot));
  vec2 q = vec2(aCorner.x * k.x - aCorner.y * k.y, aCorner.x * k.y + aCorner.y * k.x) * size;
  vec3 rt = vec3(viewMatrix[0][0], viewMatrix[1][0], viewMatrix[2][0]), up = vec3(viewMatrix[0][1], viewMatrix[1][1], viewMatrix[2][1]), fw = vec3(viewMatrix[0][2], viewMatrix[1][2], viewMatrix[2][2]);
  vCn = aCorner * (1. + aData.y * .001) + vec2(0., 0.);
  vN = normalize(R * normal + (rt * q.x + up * q.y) / max(size, .01) * .42 + fw * .18);
#if defined(SHADOW) || defined(IMPOSTOR)
  vSh = 1.;
#else
  vSh = sunShadow(wp + R * normal * .35);
#endif
  wp += rt * q.x + up * q.y;
  float cell = floor(aData.w); vCell = cell; vAo = fract(aData.w); vHue = iVar.y;
  vUv = (aCorner * .488 + .5 + vec2(mod(cell, 2.), 1. - floor(cell / 2.))) * .5; vW = wp;
#if !defined(SHADOW) && !defined(IMPOSTOR)
  // worked out per card, not per pixel: the canopy is most of what the screen shows
  vFog = fogAt(wp); vBack = pow(max(dot(normalize(wp - cameraPosition), uSunDir), 0.), 3.) * (.3 + .7 * vSh) * (.45 + .55 * vAo);
#endif
  gl_Position = projectionMatrix * viewMatrix * vec4(wp, 1.);
}`;
const FOLIAGE_F = /* glsl */ `
uniform sampler2D uMap; uniform vec3 uFolShade, uFolBody, uFolLit, uFolThru; uniform float uFolThruK, uNight;
varying vec2 vUv, vCn; varying vec3 vW, vN; varying vec4 vFog; varying float vAo, vHue, vSh, vCell, vBack;
float mipOf(){ vec2 dx = dFdx(vUv * 1024.), dy = dFdy(vUv * 1024.); return max(0., .5 * log2(max(dot(dx, dx), dot(dy, dy)))); }
void main(){
  vec4 t = texture2D(uMap, vUv); float mip = mipOf(), a = t.a * (1. + mip * .32);
  float far = smoothstep(1.6, 3.6, mip); if (far > 0.) a -= smoothstep(.62, 1.05, length(vCn) + (vnoise(vCn * 2.7 + vHue * 37. + floor(vAo * 23.)) - .5) * .95) * far * 1.1; // ragged edges, so distant clumps never read as discs
#ifdef SHADOW
  if (a < .5) discard; gl_FragColor = vec4(gl_FragCoord.z, gl_FragCoord.z * gl_FragCoord.z, 0., 1.);
#elif defined(IMPOSTOR)
  if (a < .5) discard; vec3 n = normalize((viewMatrix * vec4(normalize(vN), 0.)).xyz); gl_FragColor = vec4(n.xy * .5 + .5, clamp(vAo * mix(.6, 1.1, smoothstep(.35, .9, dot(t.rgb, vec3(.33)))), 0., 1.), 1.);
#else
  a = clamp((a - .5) / max(fwidth(a), .0001) + .5, 0., 1.); if (a < .06) discard;
  vec3 n = normalize(vN);
  float ndl = dot(n, uSunDir) * .5 + .5, lit = pow(ndl, 1.1) * mix(.5, 1., vSh) * mix(.42, 1.08, vAo);
  float sky = n.y * .5 + .5; lit = lit * .8 + sky * .3 * mix(.45, 1., vAo);
  vec3 c = mix(uFolShade, uFolBody, smoothstep(.1, .5, lit)); c = mix(c, uFolLit, smoothstep(.46, .92, lit));
  c = mix(c, c * vec3(1.05, .93, .97), smoothstep(.5, 1., vHue)); c = mix(c, c * vec3(1.02, 1.05, 1.03), smoothstep(.45, 0., vHue));
  float lum = dot(t.rgb, vec3(.33)); vec3 det = t.rgb / max(lum, .05);
  float crisp = smoothstep(4.6, 1.2, mip); // up close you see petals, further off only light
  c *= mix(vec3(1.), det, .22 + .4 * crisp) * mix(1., mix(.7, 1.1, smoothstep(.4, .88, lum)), .3 + .7 * crisp);
  c += uFolThru * uFolThruK * vBack * smoothstep(.3, .85, lum) * t.rgb;
  if (uNight > .01) c += t.rgb * lamps(vW, n, .9) * 1.25;
  gl_FragColor = finish(mix(c, vFog.rgb, vFog.a), a);
#endif
}`;
const BARK_V = /* glsl */ `
attribute float aAo; attribute vec4 iPos, iVar; varying vec2 vUv; varying vec3 vW, vN; varying float vAo, vY;
void main(){
  float c = cos(iVar.x), s = sin(iVar.x); mat3 R = mat3(c, 0, -s, 0, 1, 0, s, 0, c);
  vec3 wp = iPos.xyz + R * position * iPos.w; float high = clamp(position.y * .16, 0., 1.);
  wp.xz += vec2(.13, .07) * (windAt(wp.xz) - .35) * high * 2.2 * smoothstep(1.5, 4., position.y);
  vUv = uv; vW = wp; vN = R * normal; vAo = aAo; vY = position.y; gl_Position = projectionMatrix * viewMatrix * vec4(wp, 1.);
}`;
const BARK_F = /* glsl */ `
uniform sampler2D uMap; uniform vec3 uFolShade; varying vec2 vUv; varying vec3 vW, vN; varying float vAo, vY;
void main(){
#ifdef SHADOW
  gl_FragColor = vec4(gl_FragCoord.z, gl_FragCoord.z * gl_FragCoord.z, 0., 1.);
#elif defined(IMPOSTOR)
  gl_FragColor = vec4(.5, .5, 0., 1.);
#else
  vec3 t = texture2D(uMap, vUv).rgb; float h = dot(t, vec3(.33));
  vec3 n = normalize(vN); float bx = dFdx(h), by = dFdy(h); n = normalize(n - (dFdx(vW) * bx + dFdy(vW) * by) / max(dot(dFdx(vW), dFdx(vW)), 1e-6) * .012);
  vec3 alb = pow(t, vec3(1.25)) * vec3(1.02, .82, .8) * 1.15;
  float moss = smoothstep(.35, .75, vnoise(vW.xz * 2.4 + vW.y * 1.7) + n.y * .5 + smoothstep(1.3, 0., vY) * .42 - .1); alb = mix(alb, vec3(.13, .17, .035) * (.55 + h * 2.2), moss * .85);
  alb = mix(alb, uFolShade * .42, clamp(vAo - 1., 0., 1.) * .8); // twigs take the colour of the blossom around them
  float sh = sunShadow(vW + n * .25), ndl = max(dot(n, uSunDir) * .86 + .14, 0.);
  vec3 amb = mix(uGndAmb, uSkyAmb, n.y * .5 + .5) * mix(.35, 1., min(vAo, 1.)), v = normalize(cameraPosition - vW);
  float rim = pow(1. - max(dot(n, v), 0.), 3.) * max(dot(-v, uSunDir) * .5 + .5, 0.);
  vec3 c = alb * (uSunCol * ndl * sh + amb + lamps(vW, n, .35)) + uFogSun * rim * .16 * sh;
  gl_FragColor = finish(applyFog(c, vW), 1.);
#endif
}`;

export const createForest = (shared: Uniforms, tex: { blossom: THREE.Texture; bark: THREE.Texture }, plants: Plant[], q: { keep: number; a2c: boolean; defines: Record<string, string | number> }) => {
  const group = new THREE.Group(), specs = [growTree(3), growTree(8, { spread: 1.08 }), growTree(21, { lean: 0.32 }), growTree(34, { height: 1.12 }), growTree(55, { spread: 1.12, lean: 0.24 })];
  const uni: Uniforms = { ...shared, uMap: { value: tex.blossom }, uDetail: { value: 1 }, uNearKeep: { value: q.keep }, uEye: { value: new THREE.Vector3() } }, barkUni: Uniforms = { ...shared, uMap: { value: tex.bark } };
  const make = (vs: string, fs: string, u: Uniforms, shadow: boolean, extra: Record<string, number> = {}) => new THREE.ShaderMaterial({
    uniforms: u, vertexShader: COMMON + LIGHT + FOG + vs, fragmentShader: COMMON + LIGHT + FOG + OUTPUT + fs, defines: { ...q.defines, ...(shadow ? { SHADOW: 1 } : {}), ...extra },
    side: vs === FOLIAGE_V ? THREE.DoubleSide : THREE.FrontSide, alphaToCoverage: !shadow && vs === FOLIAGE_V && q.a2c,
  });
  const mats = { leaf: make(FOLIAGE_V, FOLIAGE_F, uni, false), bark: make(BARK_V, BARK_F, barkUni, false) };
  const shadowMats = { leaf: make(FOLIAGE_V, FOLIAGE_F, uni, true), bark: make(BARK_V, BARK_F, barkUni, true) };
  shadowMats.bark.side = THREE.DoubleSide;
  type Batch = { mesh: THREE.Mesh; geo: THREE.InstancedBufferGeometry; pos: THREE.InstancedBufferAttribute; vr: THREE.InstancedBufferAttribute; kind: number; lod: number; leaf: boolean };
  const batches: Batch[] = [];
  specs.forEach((sp, kind) => {
    const cap = plants.filter((p) => p.kind === kind).length;
    const add = (src: THREE.BufferGeometry, lod: number, leaf: boolean) => {
      const geo = src instanceof THREE.InstancedBufferGeometry ? src : (Object.assign(new THREE.InstancedBufferGeometry(), {}) as THREE.InstancedBufferGeometry).copy(src as THREE.InstancedBufferGeometry);
      const pos = new THREE.InstancedBufferAttribute(new Float32Array(cap * 4), 4), vr = new THREE.InstancedBufferAttribute(new Float32Array(cap * 4), 4);
      pos.setUsage(THREE.DynamicDrawUsage); vr.setUsage(THREE.DynamicDrawUsage); geo.setAttribute('iPos', pos); geo.setAttribute('iVar', vr); geo.instanceCount = 0;
      const mesh = new THREE.Mesh(geo, leaf ? mats.leaf : mats.bark); mesh.frustumCulled = false; mesh.renderOrder = leaf ? 2 : 1; mesh.userData.shadow = leaf ? shadowMats.leaf : shadowMats.bark; group.add(mesh);
      batches.push({ mesh, geo, pos, vr, kind, lod, leaf });
    };
    LOD.forEach((k, i) => add(cardGeometry(sp.cards, k), i, true)); add(sp.bark, 0, false); add(sp.barkLow, 1, false);
  });
  const frustum = new THREE.Frustum(), m = new THREE.Matrix4(), ball = new THREE.Sphere(), last = { p: new THREE.Vector3(1e9, 0, 0), d: new THREE.Vector3() }, dir = new THREE.Vector3();
  /** Sorts trees into detail levels and leaves out the ones off screen. */
  const fill = (eye: THREE.Vector3, vis: (b: THREE.Sphere) => boolean, far: number, least = 0) => {
    const n = batches.map(() => 0);
    const list = plants.map((p) => ({ p, d: Math.hypot(p.x - eye.x, p.z - eye.z) })).filter(({ p, d }) => d < far && vis(ball.set(new THREE.Vector3(p.x, p.y + 4 * p.s, p.z), 7.6 * p.s))).sort((a, b) => a.d - b.d);
    for (const { p, d } of list) {
      const lod = Math.max(least, d < 27 * q.keep + 8 ? 0 : d < 58 * q.keep + 8 ? 1 : 2), bl = d < 30 ? 0 : 1;
      batches.forEach((b, i) => { if (b.kind !== p.kind || b.lod !== (b.leaf ? lod : bl)) return; if (!b.leaf && d > 120) return; const k = n[i]++; b.pos.setXYZW(k, p.x, p.y, p.z, p.s); b.vr.setXYZW(k, p.rot, p.hue, 0, 0); });
    }
    batches.forEach((b, i) => { b.geo.instanceCount = n[i]; b.mesh.visible = n[i] > 0; if (n[i]) { b.pos.needsUpdate = true; b.vr.needsUpdate = true; } });
  };
  return {
    group, mats, specs, batches,
    update(cam: THREE.PerspectiveCamera, force = false) {
      uni.uEye.value.copy(cam.position); cam.getWorldDirection(dir);
      if (!force && last.p.distanceTo(cam.position) < 1.2 && last.d.dot(dir) > 0.9975) return;
      last.p.copy(cam.position); last.d.copy(dir);
      m.multiplyMatrices(cam.projectionMatrix, cam.matrixWorldInverse); frustum.setFromProjectionMatrix(m); fill(cam.position, (b) => { b.radius += 3; return frustum.intersectsSphere(b); }, 260);
    },
    /** Photographs four trees from the side, storing their shape, so thousands can stand on the horizon as flat cards. */
    impostors(gl: THREE.WebGLRenderer, size: number) {
      const rt = new THREE.WebGLRenderTarget(size, size, { type: THREE.UnsignedByteType, minFilter: THREE.LinearMipmapLinearFilter, magFilter: THREE.LinearFilter, generateMipmaps: true, samples: 4 }), s = new THREE.Scene(), c = new THREE.OrthographicCamera(-8, 8, 8, -8, 0.1, 80);
      const keepU = { ...uni, uNearKeep: { value: 50 }, uEye: { value: new THREE.Vector3(0, 0, 40) } }, lm = make(FOLIAGE_V, FOLIAGE_F, keepU, false, { IMPOSTOR: 1 }), bm = make(BARK_V, BARK_F, barkUni, false, { IMPOSTOR: 1 }); bm.side = THREE.DoubleSide; lm.alphaToCoverage = false;
      const prev = gl.getRenderTarget(), col = gl.getClearColor(new THREE.Color()), al = gl.getClearAlpha(), auto = gl.autoClear; gl.setClearColor(0x808000, 0); gl.setRenderTarget(rt); gl.clear(); gl.autoClear = false;
      for (let i = 0; i < 4; i++) {
        const one = (g: THREE.BufferGeometry) => { const k = new THREE.InstancedBufferGeometry(); k.index = g.index; for (const n in g.attributes) if (n !== 'iPos' && n !== 'iVar') k.setAttribute(n, g.attributes[n]); k.setAttribute('iPos', new THREE.InstancedBufferAttribute(new Float32Array([0, -4.6, 0, 1.15]), 4)); k.setAttribute('iVar', new THREE.InstancedBufferAttribute(new Float32Array([i * 1.7, 0.5, 0, 0]), 4)); k.instanceCount = 1; return k; };
        s.clear(); for (const [g, mt] of [[batches.find((b) => b.kind === i && b.lod === 0 && b.leaf)!.geo, lm], [batches.find((b) => b.kind === i && b.lod === 0 && !b.leaf)!.geo, bm]] as const) { const o = new THREE.Mesh(one(g), mt); o.frustumCulled = false; s.add(o); }
        const h = size / 2; rt.viewport.set((i % 2) * h, Math.floor(i / 2) * h, h, h); rt.scissor.copy(rt.viewport); rt.scissorTest = true; gl.setRenderTarget(rt); c.position.set(0, 13, 38); c.lookAt(0, 0, 0); c.updateMatrixWorld(); gl.clearDepth(); gl.render(s, c);
      }
      rt.viewport.set(0, 0, size, size); rt.scissorTest = false; gl.setRenderTarget(prev); gl.setClearColor(col, al); gl.autoClear = auto; lm.dispose(); bm.dispose(); return rt.texture;
    },
    /** Before the shadow pass: everything around a stop, whether the camera sees it or not. */
    prepareShadow(c: THREE.Vector3, r: number) { uni.uEye.value.copy(c); fill(c, () => true, r, 1); last.p.set(1e9, 0, 0); },
    clearance: smooth,
  };
};
export type Forest = ReturnType<typeof createForest>;
