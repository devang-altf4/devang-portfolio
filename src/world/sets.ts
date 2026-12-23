import * as THREE from 'three';
import { COMMON, FOG, LAMPS, LIGHT, OUTPUT } from './glsl';
import type { Uniforms } from './env';
import { grab } from './grab';
import { heightAt, POND, walk } from './land';
import { boxes, put, rock, solid } from './solid';
import { clamp, mix, smooth } from './rng';

export type Picture = { id: string; image: string; video?: string; href?: string; veil?: [number, number, number, number] };
type Defs = Record<string, string | number>;
type Maps = Record<'wood' | 'stone' | 'paper', THREE.Texture>;

// ---------------------------------------------------------------- pictures
const PIC_V = /* glsl */ `varying vec2 vUv; varying vec3 vW, vN; uniform float uHang; void main(){ vUv = uv; vec3 p = position; float k = (1. - uv.y); p.z += sin(uTime * .8 + uv.y * 2.4) * .05 * uHang * k; vec4 w = modelMatrix * vec4(p, 1.); vW = w.xyz; vN = normalize(mat3(modelMatrix) * normal); gl_Position = projectionMatrix * viewMatrix * w; }`;
const PIC_F = /* glsl */ `
uniform sampler2D uMap, uVid, uPaper; uniform float uHas, uHasV, uLit, uHover, uNight; uniform vec2 uFit; uniform vec4 uVeil; varying vec2 vUv; varying vec3 vW, vN;
void main(){
  vec2 q = (vUv - .5) * uFit + .5; vec3 blank = vec3(.9, .885, .86) * (.94 + .1 * texture2D(uPaper, vUv * 2.).r), c = blank;
  if (uHas > 0.) {
    vec3 t = texture2D(uMap, q).rgb;
    if (uVeil.z > 0. && q.x > uVeil.x && q.x < uVeil.x + uVeil.z && q.y > uVeil.y && q.y < uVeil.y + uVeil.w) t = textureLod(uMap, uVeil.xy + (floor((q - uVeil.xy) / uVeil.zw * vec2(9., 7.)) + .5) / vec2(9., 7.) * uVeil.zw, 5.).rgb;
    if (uHasV > 0.) t = mix(t, texture2D(uVid, q).rgb, uHasV);
    c = mix(blank, t, uHas);
  }
  vec2 e = min(vUv, 1. - vUv); float inner = smoothstep(0., .035, min(e.x * 1.5, e.y)); vec3 n = normalize(vN), v = normalize(cameraPosition - vW);
  float sheen = pow(1. - abs(dot(n, v)), 4.) * .12; float day = max(dot(n, uSunDir), 0.) * .16 * sunShadow(vW + n * .2);
  vec3 k = c * (uLit * (1. + uHover * .12) + day * uSunCol) * mix(.86, 1., inner) + uSkyAmb * sheen;
  // screenshots should look like themselves: undo the highlight roll-off, and keep the mist off them up close
  vec3 y = min(k, .94); k = mix(k, mix(y, .62 - .38 * log(max(1. - (y - .62) / .38, .02)), step(.62, y)), .85);
  gl_FragColor = finish(mix(k, applyFog(k, vW), smoothstep(5., 26., distance(cameraPosition, vW))), 1.);
}`;

export const createPictures = (shared: Uniforms, maps: Maps, defines: Defs) => {
  const list: Pic[] = [], blank = new THREE.DataTexture(new Uint8Array([230, 226, 220, 255]), 1, 1); blank.colorSpace = THREE.SRGBColorSpace; blank.needsUpdate = true;
  const make = (p: Picture, w: number, h: number, hang = 0) => {
    const g = new THREE.PlaneGeometry(w, h, 1, hang ? 12 : 1), u: Uniforms = { ...shared, uMap: { value: blank }, uVid: { value: blank }, uPaper: { value: maps.paper }, uHas: { value: 0 }, uHasV: { value: 0 }, uLit: { value: 1 }, uHover: { value: 0 }, uHang: { value: hang }, uFit: { value: new THREE.Vector2(1, 1) }, uVeil: { value: new THREE.Vector4(...(p.veil ?? [0, 0, 0, 0])) } };
    const mesh = new THREE.Mesh(g, new THREE.ShaderMaterial({ uniforms: u, vertexShader: COMMON + PIC_V, fragmentShader: COMMON + LIGHT + FOG + OUTPUT + PIC_F, side: THREE.DoubleSide, defines })); mesh.renderOrder = 1;
    const it: Pic = { ...p, mesh, u, w, h, state: 0, tone: new THREE.Color(0.8, 0.76, 0.72), want: false, playing: false }; mesh.userData.pic = it; list.push(it); return it;
  };
  const fit = (it: Pic, a: number) => { const b = it.w / it.h; (it.u.uFit.value as THREE.Vector2).set(a > b ? b / a : 1, a > b ? 1 : a / b); };
  const load = async (it: Pic) => {
    it.state = 1;
    try {
      const bmp = await createImageBitmap(await grab(it.image), { imageOrientation: 'flipY', colorSpaceConversion: 'none' });
      const t = new THREE.Texture(bmp); t.flipY = false; t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; t.needsUpdate = true; fit(it, bmp.width / bmp.height); it.next = t;
      const c = document.createElement('canvas'); c.width = c.height = 4; const x = c.getContext('2d')!; x.drawImage(bmp, 0, 0, 4, 4); const d = x.getImageData(0, 0, 4, 4).data; let r = 0, g = 0, b = 0; for (let i = 0; i < 64; i += 4) { r += d[i]; g += d[i + 1]; b += d[i + 2]; }
      it.tone.setRGB(r / 4080, g / 4080, b / 4080, THREE.SRGBColorSpace); const m = Math.max(it.tone.r, it.tone.g, it.tone.b, 0.05); it.tone.multiplyScalar(0.85 / m).lerp(new THREE.Color(0.85, 0.78, 0.7), 0.3);
    } catch { it.state = 0; it.rest = performance.now() + 8000; }
  };
  const video = (it: Pic, on: boolean) => {
    if (!it.video) return;
    if (on && !it.el) { const v = document.createElement('video'); v.muted = true; v.loop = true; v.playsInline = true; v.preload = 'auto'; v.src = it.video; it.el = v; }
    const v = it.el; if (!v) return;
    if (on && !it.playing) { it.playing = true; v.play().then(() => { if (!it.vt) { it.vt = new THREE.VideoTexture(v); it.vt.colorSpace = THREE.SRGBColorSpace; it.u.uVid.value = it.vt; } }).catch(() => { it.playing = false; }); }
    else if (!on && it.playing) { it.playing = false; v.pause(); }
  };
  let gap = 0;
  return {
    list, make, load, /** Set by the world: puts a texture on the graphics chip now, not in the middle of a frame that needs it. */ upload: (() => {}) as (t: THREE.Texture) => void, /** Loads everything, nearest first, once the visitor is in. */ ahead: false,
    /** Loads what is near, plays only what is being looked at. */
    update(cam: THREE.Vector3, dt: number, focus: string | null) {
      // one picture at a time: fetch the nearest missing one, and hand at most one finished picture to the chip per beat
      const p = new THREE.Vector3(); let near: Pic | null = null, best = 1e9; gap -= dt;
      const done = gap <= 0 ? list.find((x) => x.next && x.state === 1) : undefined; if (done) { this.upload(done.next!); done.u.uMap.value = done.next!; done.next = undefined; done.state = 2; gap = 0.09; }
      const now = performance.now(); for (const it of list) { if (it.state !== 0 || (it.rest ?? 0) > now) continue; const d = it.want ? 0 : it.mesh.getWorldPosition(p).distanceTo(cam); if (d < best) { best = d; near = it; } }
      if (near && (best < 70 || this.ahead) && list.filter((x) => x.state === 1).length < (best < 40 ? 3 : 1)) void load(near);
      for (const it of list) {
        const has = it.u.uHas, hv = it.u.uHasV; has.value += ((it.state === 2 ? 1 : 0) - has.value) * Math.min(1, dt * 3);
        const on = focus === it.id && it.state === 2; video(it, on); const ready = !!it.vt && !!it.el && it.el.readyState > 2 && it.playing; hv.value += ((ready ? 1 : 0) - hv.value) * Math.min(1, dt * 4); if (hv.value < 0.004) hv.value = 0;
        it.u.uHover.value += ((it.hover ? 1 : 0) - it.u.uHover.value) * Math.min(1, dt * 8);
      }
    },
  };
};
export type Pic = Picture & { mesh: THREE.Mesh; u: Uniforms; w: number; h: number; state: 0 | 1 | 2; tone: THREE.Color; want: boolean; playing: boolean; el?: HTMLVideoElement; vt?: THREE.VideoTexture; hover?: boolean; next?: THREE.Texture; /** After a failed download: not before this moment again. */ rest?: number };

// ---------------------------------------------------------------- folding screens
export type FoldingScreen = { group: THREE.Group; pics: Pic[]; open: (o: number, stagger?: number) => void; width: number; centers: THREE.Vector3[]; normals: THREE.Vector3[] };
export const foldingScreen = (pics: ReturnType<typeof createPictures>, wood: THREE.Material, items: Picture[], o: { w: number; aspect: number; zig: number; angles?: number[]; anchor?: 'mid' | 'start' }): FoldingScreen => {
  const f = 0.055, mat = 0.05, iw = o.w - 2 * (f + mat), ih = iw / o.aspect, h = ih + 2 * (f + mat), y0 = 0.14, group = new THREE.Group();
  const frame = boxes([[o.w / 2, y0 + f / 2, 0, o.w, f, 0.06], [o.w / 2, y0 + h - f / 2, 0, o.w, f, 0.06], [f / 2, y0 + h / 2, 0, f, h, 0.06], [o.w - f / 2, y0 + h / 2, 0, f, h, 0.06], [f / 2, y0 / 2, 0, f, y0, 0.06], [o.w - f / 2, y0 / 2, 0, f, y0, 0.06], [o.w / 2, y0 + h / 2, -0.012, o.w - f, h - f, 0.012]]);
  const leaves = items.map((it) => { const g = new THREE.Group(), p = pics.make(it, iw, ih); p.mesh.position.set(o.w / 2, y0 + h / 2, 0.016); const mt = new THREE.Mesh(new THREE.PlaneGeometry(o.w - f, h - f), (p.mesh.material as THREE.ShaderMaterial).clone()); (mt.material as THREE.ShaderMaterial).uniforms = { ...p.u, uHas: { value: 0 }, uHasV: { value: 0 } }; mt.position.set(o.w / 2, y0 + h / 2, 0.006); mt.renderOrder = 1; g.add(put(frame, wood), mt, p.mesh); group.add(g); return { g, p }; });
  const n = items.length, centers = items.map(() => new THREE.Vector3()), normals = items.map(() => new THREE.Vector3()), base = o.angles ?? items.map(() => 0);
  const open = (v: number, stagger = 0) => {
    let x = 0, z = 0; const at: [number, number, number][] = [];
    for (let i = 0; i < n; i++) { const k = smooth(0, 1, clamp(v * (1 + stagger) - (stagger * i) / Math.max(1, n - 1))), s = i % 2 ? 1 : -1, a = mix(base[0], base[i], k) + s * mix(1.5, o.zig, k); at.push([x, z, a]); x += Math.cos(a) * o.w; z -= Math.sin(a) * o.w; }
    const ox = o.anchor === 'start' ? 0 : x / 2, oz = o.anchor === 'start' ? 0 : z / 2;
    leaves.forEach(({ g }, i) => { g.position.set(at[i][0] - ox, 0, at[i][1] - oz); g.rotation.y = at[i][2]; });
    group.updateMatrixWorld(true); leaves.forEach(({ p }, i) => { p.mesh.getWorldPosition(centers[i]); normals[i].set(0, 0, 1).transformDirection(p.mesh.matrixWorld); });
  };
  open(1); return { group, pics: leaves.map((l) => l.p), open, width: o.w * n * Math.cos(o.zig), centers, normals };
};

/** A tall paper scroll on two dowels, hung from the branches. */
export const hangingScroll = (pics: ReturnType<typeof createPictures>, wood: THREE.Material, it: Picture, w: number, aspect: number) => {
  const g = new THREE.Group(), h = w / aspect, p = pics.make(it, w, h, 1); p.mesh.position.y = -h / 2 - 0.1;
  g.add(p.mesh, put(boxes([[0, -0.07, 0, w + 0.2, 0.06, 0.06], [-w / 2 + 0.05, 2.4, 0, 0.012, 4.9, 0.012], [w / 2 - 0.05, 2.4, 0, 0.012, 4.9, 0.012]]), wood));
  const rod = put(boxes([[0, -h - 0.13, 0, w + 0.2, 0.06, 0.06]]), wood); g.add(rod); return { group: g, pic: p, h };
};

// ---------------------------------------------------------------- lanterns
const GLOW_F = /* glsl */ `uniform sampler2D uPaper, uFace; uniform float uOn, uFaceOn; varying vec3 vW, vN, vL; varying vec2 vUv;
void main(){ vec3 n = normalize(vN); float t = texture2D(uPaper, vUv * 1.4).r; vec3 day = vec3(.9, .87, .81) * (uSunCol * max(dot(n, uSunDir), 0.) * .7 + uSkyAmb * 1.1); float core = 1. - length((vUv - vec2(.5, .42)) * vec2(1.1, .95)) * .85; vec3 hot = mix(vec3(1., .5, .2), vec3(1., .86, .62), clamp(core + .12, 0., 1.)) * (.62 + .72 * max(core, 0.)) * (.8 + .36 * t);
  vec3 c = mix(day, hot, uOn); if (uFaceOn > 0.) { float k = texture2D(uFace, vUv).r; c *= mix(vec3(1.), mix(vec3(.2, .1, .08), vec3(1.), k), uFaceOn); } gl_FragColor = finish(applyFog(c, vW), 1.); }`;
const HALO_F = /* glsl */ `varying vec2 vUv; uniform vec3 uHue; uniform float uOn; void main(){ float r = length(vUv - .5) * 2.; float a = pow(max(1. - r, 0.), 2.6); gl_FragColor = vec4(uHue * a * uOn, 0.); }`;
export type Lantern = { group: THREE.Group; on: { value: number }; light: THREE.Vector3; hue: THREE.Color; halo: THREE.Mesh };
export const createLanterns = (shared: Uniforms, maps: Maps, wood: THREE.Material, defines: Defs) => {
  const s = 0.44, h = 0.62, y = 1.28, geo = boxes([[0, 0.62, 0, 0.13, 1.24, 0.13], [0, y - 0.03, 0, 0.6, 0.06, 0.6], [0, y + h + 0.02, 0, 0.56, 0.05, 0.56], ...([-1, 1] as const).flatMap((a) => ([-1, 1] as const).map((b) => [a * s * 0.52, y + h / 2, b * s * 0.52, 0.045, h, 0.045] as [number, number, number, number, number, number]))]);
  const roof = new THREE.ConeGeometry(0.62, 0.3, 4, 1); roof.rotateY(Math.PI / 4); roof.translate(0, y + h + 0.19, 0); const box = new THREE.BoxGeometry(s, h, s); box.translate(0, y + h / 2, 0);
  const V = /* glsl */ `varying vec3 vW, vN, vL; varying vec2 vUv; void main(){ vUv = uv; vL = position; vec4 w = modelMatrix * vec4(position, 1.); vW = w.xyz; vN = normalize(mat3(modelMatrix) * normal); gl_Position = projectionMatrix * viewMatrix * w; }`;
  const HV = /* glsl */ `varying vec2 vUv; void main(){ vUv = uv; vec4 c = viewMatrix * modelMatrix[3]; c.xy += position.xy * vec2(length(modelMatrix[0].xyz), length(modelMatrix[1].xyz)); c.z += .4; gl_Position = projectionMatrix * c; }`;
  const make = (scale = 1, face?: THREE.Texture): Lantern => {
    const on = { value: 0 }, group = new THREE.Group(), hue = new THREE.Color('#ffb066'), g = new THREE.Mesh(box, new THREE.ShaderMaterial({ uniforms: { ...shared, uPaper: { value: maps.paper }, uFace: { value: face ?? maps.paper }, uFaceOn: { value: face ? 1 : 0 }, uOn: on }, vertexShader: V, fragmentShader: COMMON + FOG + OUTPUT + GLOW_F, defines })); g.renderOrder = 1;
    const halo = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), new THREE.ShaderMaterial({ uniforms: { ...shared, uHue: { value: new THREE.Color('#ff9a4d').multiplyScalar(0.55) }, uOn: on }, vertexShader: COMMON + HV, fragmentShader: COMMON + HALO_F, transparent: true, depthWrite: false, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneFactor, blendSrcAlpha: THREE.ZeroFactor, blendDstAlpha: THREE.OneFactor })); halo.position.y = y + h / 2; halo.scale.setScalar(3.2); halo.renderOrder = 21;
    group.add(put(geo, wood), put(roof, wood), g, halo); group.scale.setScalar(scale); return { group, on, light: new THREE.Vector3(0, (y + h / 2) * scale, 0), hue, halo };
  };
  return { make };
};

// ---------------------------------------------------------------- the pond
export const RIPPLES = 10;
const WATER_F = /* glsl */ `
#define RIPPLES ${RIPPLES}
uniform sampler2D uMirror; uniform mat4 uMirrorMat; uniform vec4 uRip[RIPPLES]; uniform vec3 uRipC[RIPPLES]; uniform float uHasMirror; uniform vec3 uMid, uHor, uZen, uGlow, uFolBody; varying vec3 vW;
void main(){
  vec2 p = vW.xz; vec2 g = vec2(vnoise(p * .8 + uTime * .16) - .5, vnoise(p * .8 + 40. - uTime * .13) - .5) * .022; vec3 lines = vec3(0.);
  for (int i = 0; i < RIPPLES; i++) { vec4 r = uRip[i]; float age = uTime - r.z; if (r.w <= 0. || age < 0. || age > 9.) continue; vec2 d = p - r.xy; float l = length(d), front = age * 2.3; float env = exp(-pow((l - front) / (.7 + age * .42), 2.)) * smoothstep(9., 4., age) * r.w / (1. + l * .12); float ph = (l - front) * 6.4; g += d / max(l, .01) * cos(ph) * env * .085; lines += uRipC[i] * smoothstep(.82, 1., sin(ph)) * env; }
  vec3 v = normalize(cameraPosition - vW), n = normalize(vec3(g.x, 1., g.y)); float fr = .06 + .94 * pow(1. - max(dot(n, v), 0.), 4.2);
  vec3 r = reflect(-v, n); vec3 sky = mix(uHor, mix(uMid, uZen, smoothstep(.12, .7, r.y)), smoothstep(0., .22, r.y)); sky = mix(sky, uFolBody * .75, smoothstep(.34, .1, r.y) * .75);
  vec4 q = uMirrorMat * vec4(vW, 1.); vec2 uv = q.xy / q.w + g * vec2(1.1, 2.1); vec3 m = mix(sky, texture2D(uMirror, clamp(uv, .002, .998)).rgb, uHasMirror);
  vec3 deep = vec3(.05, .07, .085) * (uSkyAmb + .15) + uFolBody * .035; float spec = pow(max(dot(r, uSunDir), 0.), 420.) * 1.5 + pow(max(dot(r, uSunDir), 0.), 26.) * .07; spec *= mix(1., smoothstep(.35, 1.1, max(m.r, m.g)), uHasMirror);
  vec3 c = mix(deep, m * .94, clamp(fr * 1.5 + .22, 0., 1.)) + uGlow * uSunCol * spec * .5 + lines;
  gl_FragColor = finish(applyFog(c, vW), 1.);
}`;
export const createPond = (shared: Uniforms, defines: Defs, size: number) => {
  const rt = new THREE.WebGLRenderTarget(size, Math.round(size * 0.62), { type: THREE.HalfFloatType, samples: 0 }), mc = new THREE.PerspectiveCamera(), mat = new THREE.Matrix4(), plane = new THREE.Plane(), clip = new THREE.Vector4(), qv = new THREE.Vector4();
  const rip = Array.from({ length: RIPPLES }, () => new THREE.Vector4(0, 0, -100, 0)), ripC = Array.from({ length: RIPPLES }, () => new THREE.Color(0, 0, 0)); let next = 0;
  const u: Uniforms = { ...shared, uMirror: { value: rt.texture }, uMirrorMat: { value: mat }, uRip: { value: rip }, uRipC: { value: ripC }, uHasMirror: { value: size ? 1 : 0 } };
  const g = new THREE.CircleGeometry(1, 48); g.rotateX(-Math.PI / 2); const mesh = new THREE.Mesh(g, new THREE.ShaderMaterial({ uniforms: u, vertexShader: 'varying vec3 vW; void main(){ vec4 w = modelMatrix * vec4(position, 1.); vW = w.xyz; gl_Position = projectionMatrix * viewMatrix * w; }', fragmentShader: COMMON + LIGHT + FOG + OUTPUT + WATER_F, defines }));
  mesh.position.set(POND.x, POND.y, POND.z); mesh.scale.set(POND.rx * 1.5, 1, POND.rz * 1.5); mesh.renderOrder = 7;
  return {
    mesh, u, ripple(x: number, z: number, t: number, k = 1, c = '#ffd9a0') { rip[next].set(x, z, t, k); ripC[next].set(c).multiplyScalar(0.55); next = (next + 1) % RIPPLES; },
    /** Draws the forest upside down into a small picture, only while the pond is in view. */
    mirror(gl: THREE.WebGLRenderer, scene: THREE.Scene, cam: THREE.PerspectiveCamera, before?: () => void, after?: () => void) {
      if (!size) return; const y = POND.y; mc.copy(cam, false); mc.position.set(cam.position.x, 2 * y - cam.position.y, cam.position.z);
      const f = new THREE.Vector3(0, 0, -1).applyQuaternion(cam.quaternion), up = new THREE.Vector3(0, 1, 0).applyQuaternion(cam.quaternion); f.y *= -1; up.y *= -1; mc.up.copy(up.negate()); mc.lookAt(f.add(mc.position)); mc.updateMatrixWorld(true); mc.projectionMatrix.copy(cam.projectionMatrix);
      mat.set(0.5, 0, 0, 0.5, 0, 0.5, 0, 0.5, 0, 0, 0.5, 0.5, 0, 0, 0, 1).multiply(mc.projectionMatrix).multiply(mc.matrixWorldInverse);
      plane.set(new THREE.Vector3(0, 1, 0), -(y - 0.05)).applyMatrix4(mc.matrixWorldInverse); clip.set(plane.normal.x, plane.normal.y, plane.normal.z, plane.constant); const e = mc.projectionMatrix.elements; qv.set((Math.sign(clip.x) + e[8]) / e[0], (Math.sign(clip.y) + e[9]) / e[5], -1, (1 + e[10]) / e[14]); clip.multiplyScalar(2 / clip.dot(qv)); e[2] = clip.x; e[6] = clip.y; e[10] = clip.z + 1; e[14] = clip.w; mc.projectionMatrixInverse.copy(mc.projectionMatrix).invert();
      const prev = gl.getRenderTarget(); mesh.visible = false; before?.(); gl.setRenderTarget(rt); gl.clear(); gl.render(scene, mc); after?.(); mesh.visible = true; gl.setRenderTarget(prev);
    },
    dispose() { rt.dispose(); },
  };
};

// ---------------------------------------------------------------- lamps for the shaders
export type Lamp = { p: THREE.Vector3; reach: number; c: THREE.Color; k: number };
/** The forest has more lamps than the shaders can hold, so the ones that matter from here are chosen each frame. */
export const feedLamps = (u: Uniforms, all: Lamp[], eye: THREE.Vector3) => {
  const near = all.filter((l) => l.k > 0.01).map((l) => ({ l, d: l.p.distanceTo(eye) - l.reach * 0.5 })).sort((a, b) => a.d - b.d).slice(0, LAMPS), P = u.uLampP.value as THREE.Vector4[], C = u.uLampC.value as THREE.Color[];
  for (let i = 0; i < LAMPS; i++) { const n = near[i]; if (!n) { P[i].w = 0; continue; } const f = 1 - smooth(30, 60, n.d); P[i].set(n.l.p.x, n.l.p.y, n.l.p.z, f > 0 ? n.l.reach : 0); C[i].copy(n.l.c).multiplyScalar(n.l.k * f); }
};

/** Mossy stones beside the path and steps up the last hill. */
export const createStones = (shared: Uniforms, maps: Maps, defines: Defs) => {
  const group = new THREE.Group(), m = solid(shared, maps.stone, { tint: '#b9b2b4', scale: 0.55, moss: 1, defines }), geos = [rock(3), rock(9), rock(17, 0.5)];
  const add = (x: number, z: number, s: number, k = 0, rot = 0, y?: number) => { const o = put(geos[k], m); o.position.set(x, y ?? heightAt(x, z) + s * 0.12, z); o.scale.setScalar(s); o.rotation.y = rot; group.add(o); return o; };
  const L: [number, number, number, number, number][] = [[-4.4, 4.6, 0.9, 0, 0.4], [5.4, 3.2, 1.05, 1, 2], [-3.2, -5.4, 0.42, 2, 1], [6.8, -50, 1.1, 0, 1], [11.8, -60, 0.7, 1, 0], [20, -79, 1.3, 2, 0.6], [4.4, -92, 0.9, 1, 1.4], [-11.6, -99, 1.1, 0, 0.2], [-2, -113, 0.7, 2, 2], [9.6, -132, 1.4, 0, 0.7], [12.4, -134.5, 0.8, 1, 1.9], [30.5, -134.6, 1.5, 2, 0.2], [37, -140, 1.8, 0, 1], [9.4, -153, 1.5, 1, 0.3], [32, -157, 1.4, 2, 2], [8, -170, 0.8, 0, 1], [-3.8, -178, 0.6, 1, 0.4], [-19.6, -214, 1.2, 0, 0.5], [-11, -228, 0.9, 2, 1.2], [-6.6, -244, 1.3, 1, 0.3], [2.6, -247, 0.9, 0, 1.5], [-3.6, -262, 1.1, 2, 0.1], [4.4, -270, 1.2, 0, 0.8], [6.2, -283, 1.3, 1, 0.5], [-5.6, -289, 0.8, 2, 0.6]];
  L.forEach(([x, z, s, k, r]) => add(x, z, s, k, r));
  const seat = add(21.4, -141.6, 1.55, 2, 0.5, POND.y - 0.16); seat.scale.set(1.5, 0.95, 1.3);
  const steps: [number, number, number, number, number, number][] = [], slab = new THREE.BoxGeometry(2.7, 0.3, 0.74, 6, 1, 3), p = slab.attributes.position; for (let i = 0; i < p.count; i++) p.setXYZ(i, p.getX(i) + Math.sin(p.getZ(i) * 5 + p.getX(i) * 2) * 0.05, p.getY(i) + Math.sin(p.getX(i) * 3.1) * 0.012, p.getZ(i) + Math.sin(p.getX(i) * 2.3) * 0.05); slab.computeVertexNormals(); void steps;
  const len = walk.getLength(); for (let s = len * 0.846; s < len * 0.975; s += 0.98) { const a = walk.getPointAt(s / len), t = walk.getTangentAt(s / len), o = put(slab, m); o.position.set(a.x, heightAt(a.x, a.z) - 0.02, a.z); o.rotation.y = Math.atan2(t.x, t.z) + Math.sin(s * 7) * 0.05; o.scale.x = 0.94 + 0.1 * Math.sin(s * 3.1); group.add(o); }
  return { group, seat: new THREE.Vector3(21.4, POND.y + 0.45, -141.6) };
};
