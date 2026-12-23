import * as THREE from 'three';
import { createEnv, type Uniforms } from './env';
import { createForest, plantForest } from './forest';
import { createGround } from './ground';
import { createAir } from './air';
import { createCrane, createLetters, inkTexture } from './paper';
import { createPost, createShadow } from './light';
import { createBranches } from './branches';
import { createFar } from './far';
import { TIERS, type Tier } from './quality';
import { createPlaces, type Pictures } from './places';
import { COMMON, OUTPUT } from './glsl';
import { bakeField, heightAt, POND, walk } from './land';
import { clamp, mix, smooth } from './rng';
import { feedLamps, type Pic } from './sets';
import { grab } from './grab';
import { BEATS, beats, cameraTrack, climb, CRANE, framed, NIGHT_SHOTS, placeAt, SHOTS, track, type Subject } from './story';

export type WorldOptions = { tier: Tier; small?: boolean; pictures: Pictures; onProgress?: (p: number) => void; ink: (g: CanvasRenderingContext2D, s: number) => void };

const FILES = { blossom: 'blossom', petals: 'petals', bark: 'bark', grass: 'grass', path: 'path', carpet: 'petal-carpet', paper: 'paper', wood: 'wood', stone: 'stone', cloud1: 'cloud-1', cloud2: 'cloud-2', mountains: 'mountains', moon: 'moon', branch1: 'branch-1', branch2: 'branch-2' } as const;
type Tex = Record<keyof typeof FILES, THREE.Texture>;

/** The same colours as `.mist` in globals.css, so the hand-over from HTML to the forest cannot be seen. */
const VEIL_F = /* glsl */ `varying vec2 vUv; uniform float uK; void main(){
  vec3 c = vUv.y < .52 ? mix(vec3(.941, .922, .906), vec3(.902, .867, .894), vUv.y / .52) : mix(vec3(.902, .867, .894), vec3(.863, .812, .878), (vUv.y - .52) / .48);
#ifndef DIRECT
  // the picture still goes through the tone curve, so send it the colour that comes out as this one
  c = mix(c / 12.92, pow((c + .055) / 1.055, vec3(2.4)), step(.04045, c)); c = mix(vec3(dot(c, vec3(.2126, .7152, .0722))), c, 1. / 1.08);
  c = mix(c, .62 - .38 * log(max(1. - (c - .62) / .38, .001)), step(.62, c));
#endif
  gl_FragColor = vec4(c, uK);
}
`;

export const bitmapTexture = async (url: string, o: { repeat?: boolean; srgb?: boolean; aniso?: number } = {}) => {
  const bmp = await createImageBitmap(await grab(url), { imageOrientation: 'flipY', premultiplyAlpha: 'none', colorSpaceConversion: 'none' });
  const t = new THREE.Texture(bmp); t.flipY = false; t.colorSpace = o.srgb === false ? THREE.NoColorSpace : THREE.SRGBColorSpace;
  t.generateMipmaps = true; t.minFilter = THREE.LinearMipmapLinearFilter; if (o.repeat) t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = o.aniso ?? 4; t.needsUpdate = true; return t;
};

export const createWorld = async (canvas: HTMLCanvasElement, opt: WorldOptions) => {
  const q = TIERS[opt.tier], direct = !q.post, defines: Record<string, string | number> = direct ? { DIRECT: 1 } : {};
  const gl = new THREE.WebGLRenderer({ canvas, antialias: direct, alpha: false, stencil: false, powerPreference: 'high-performance' });
  gl.setPixelRatio(1); gl.autoClear = true; gl.info.autoReset = false; gl.setClearColor(0xf6efe9, 1);
  let done = 0; const keys = Object.keys(FILES) as (keyof typeof FILES)[], tiled = new Set(['bark', 'grass', 'path', 'carpet', 'paper', 'wood', 'stone']);
  const tex = Object.fromEntries(await Promise.all(keys.map(async (k) => { const t = await bitmapTexture(`/world/${opt.small ? 's/' : ''}${FILES[k]}.webp`, { repeat: tiled.has(k), srgb: k !== 'paper', aniso: q.aniso }); opt.onProgress?.(++done / keys.length); return [k, t] as const; }))) as Tex;

  const env = createEnv(), shared: Uniforms = env.u, scene = new THREE.Scene(), cam = new THREE.PerspectiveCamera(42, 1, 0.12, 600);
  const plants = plantForest(), field = bakeField(plants);
  const forest = createForest(shared, tex, plants, { keep: q.keep, a2c: true, defines });
  const ground = createGround(shared, field, tex, { blades: q.blades, range: q.range, flats: q.flats, a2c: true, defines });
  const air = createAir(shared, tex, { petals: q.petals, defines });
  const letters = createLetters(shared, tex.paper, defines), ink = inkTexture(opt.ink, q.ink), crane = createCrane(shared, tex.paper, ink, defines);
  const far = createFar(shared, forest.impostors(gl, q.shadow >= 2048 ? 1024 : 512), q.far, defines);
  const branches = createBranches(shared, [tex.branch1, tex.branch2], defines);
  branches.add({ p: [-3.05, 2.95, 7.6], s: 3.1, soft: 0.9, map: 1, r: [0, 0.15, -0.04] }); branches.add({ p: [3.5, 2.95, 7.4], s: 2.1, soft: 1.3, map: 2, r: [0, -0.15, 0.06] }); branches.add({ p: [-2.35, 0.78, 8.6], s: 1.9, soft: 2.6, map: 1, r: [0, 0, 0.62] });
  const places = createPlaces(shared, tex, opt.pictures, defines, { mirror: q.mirror });
  scene.add(places.group, far.group, branches.group, forest.group, ground.group, air.group, letters.group, crane.group);
  // morning mist: covers the forest while it grows, and hides the long jumps
  const veil = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), new THREE.ShaderMaterial({ uniforms: { ...shared, uK: { value: 0 } }, vertexShader: 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = vec4(position.xy, 0., 1.); }', fragmentShader: COMMON + OUTPUT + VEIL_F, transparent: true, depthTest: false, depthWrite: false, defines })); veil.frustumCulled = false; veil.renderOrder = 95; veil.visible = false; scene.add(veil);
  scene.matrixWorldAutoUpdate = true;
  const shadow = createShadow(gl, shared, q.shadow), post = q.post ? createPost(gl, shared, { samples: q.samples, beams: q.beams }) : null;

  let w = 1, h = 1, clear = 0.36, tall = false, gate = letters.layout(false).clone();
  /** `room` says where the words are: they fill the width up to it, or on tall screens the height below it (both 0 to 1). */
  const resize = (cw: number, ch: number, dpr: number, room = cw / ch < 0.95 ? 0.46 : 0.36) => {
    clear = room;
    w = Math.max(2, Math.round(cw * dpr)); h = Math.max(2, Math.round(ch * dpr)); gl.setSize(w, h, false); cam.aspect = cw / ch; cam.updateProjectionMatrix(); post?.resize(w, h);
    const t = cw / ch < 0.95; if (t !== tall) { tall = t; gate = letters.layout(t, t ? 0.74 : 1).clone(); placeNow = -1; } camAt = cameraTrack(shotsFor(cam.aspect, tall), tall, cam.aspect, gate); craneAt = craneTrack(tall);
  };
  // shadows belong to a place. Walking into the next one draws them over a few frames, faded out until they are complete
  let bake: { c: THREE.Vector3; r: number } | null = null, shade = 1, atOnce = true;
  const bakeStep = () => { if (!bake) return; forest.prepareShadow(bake.c, bake.r + 14); if (shadow.step(scene)) bake = null; };
  const bakeShadow = (c: THREE.Vector3, day: number, r = 46) => { bake = { c, r }; shade = 0; forest.prepareShadow(c, r + 14); scene.updateMatrixWorld(true); shadow.begin(scene, c, env.sunFor(day), r); if (atOnce) { while (bake) bakeStep(); shade = 1; } };
  // ---- the story: one number in, camera, light, crane and places out
  const stops = places.galleryStops, at = (x: Pic): Subject => { const c = x.mesh.getWorldPosition(new THREE.Vector3()), n = new THREE.Vector3(0, 0, 1).transformDirection(x.mesh.matrixWorld); return { c: c.toArray() as [number, number, number], n: n.toArray() as [number, number, number], w: x.w, h: x.h }; };
  const subjects = { starz: [...places.starz.pics, places.phone.pic].map(at), kandy: places.kandy.pics.map(at), sites: places.sites.pics.map(at), readora: at(places.readora.pic) };
  const before = (i: number, d: number): [number, number, number] => { const len = walk.getLength(), v = walk.getPointAt(clamp(places.lanternU(i) - d / len, 0, 1)); return [v.x, heightAt(v.x, v.z) + 1.85, v.z]; };
  const shotsFor = (a: number, t: boolean) => [...SHOTS, ...beats(subjects.starz, ...BEATS.starz, 2, a, t, clear), ...beats(subjects.kandy, ...BEATS.kandy, 3, a, t, clear), ...beats(subjects.sites, ...BEATS.sites, 5, a, t, clear, 5.25),
    framed(subjects.readora, 6.16, 6, a, t, -0.15, clear), framed(subjects.readora, 6.82, 6, a, t, 0.2, clear), ...climb(places.steps.map((v) => [v.x, v.y + 1.75, v.z] as [number, number, number]), before, a, t), ...NIGHT_SHOTS];
  const craneKeys = [...CRANE, ...stops.filter((_, i) => i % 2 === 1).map(({ c, n }, i) => ({ s: 5.18 + i * 0.278, p: [c[0], c[1] + 1.03, c[2]] as [number, number, number], yaw: Math.atan2(n[0], n[2]) + 0.4, air: 0, size: 0.42 })),
    { s: 6.12, p: [-16.7, 0, -221.4] as [number, number, number], yaw: 1.0, air: 0, size: 0.5, ground: 0.3 }, { s: 6.84, p: [-16.7, 0, -221.4] as [number, number, number], yaw: 1.0, air: 0, size: 0.5, ground: 0.3 }, { s: 7.02, p: [-9.4, 4.4, -236] as [number, number, number], yaw: 2.5, air: 1, size: 0.75 }, { s: 7.5, p: [-1.2, 8.6, -256] as [number, number, number], yaw: 2.8, air: 1, size: 0.75 }, { s: 7.92, p: [1.4, 12.2, -281] as [number, number, number], yaw: 3.1, air: 1, size: 0.9 },
    { s: 8.2, p: [2.2, 12.2, -285] as [number, number, number], yaw: 0.2, air: 1, size: 1.1 }, { s: 8.34, p: [2.2, 12.98, -285] as [number, number, number], yaw: -0.1, air: 0, size: 2.95, tall: [-0.02, 13.0, -285] as [number, number, number], tallSize: 2.62 }, { s: 9, p: [2.2, 12.98, -285] as [number, number, number], yaw: -0.1, air: 0, size: 2.95, tall: [-0.02, 13.0, -285] as [number, number, number], tallSize: 2.62 }];
  // On a phone the letter takes 85% of the width at most, so its slow sway never pushes it off the screen.
  const craneTrack = (t: boolean) => track(craneKeys.map((k) => k.s), craneKeys.map((k): number[] => { const q = ((t && 'tall' in k && k.tall) || k.p) as [number, number, number], p = 'gate' in k && k.gate ? [gate.x, gate.y + 0.12, q[2]] : q; return [p[0], 'ground' in k ? heightAt(p[0], p[2]) + Number(k.ground) : p[1], p[2], k.yaw, Number(('pitch' in k && k.pitch) || 0), Number(('roll' in k && k.roll) || 0), k.air, t && 'tallSize' in k ? Math.min(Number(k.tallSize), 5.0 * cam.aspect) : k.size]; }));
  let camAt = cameraTrack(shotsFor(1.6, false), false, 1.6, gate), craneAt = craneTrack(false), placeNow = -1, S = 0;
  const c = new Array<number>(8), k = new Array<number>(8), look = new THREE.Vector3(), vec = new THREE.Vector3(), nudge = { x: 0, y: 0 };
  /** The opening: a flat sheet in front of the lens folds itself into the crane and joins the walk. `t` is in seconds, negative before it starts, null when it is over. */
  const intro = { t: null as number | null, px: 0.4, x: 0, y: 0 }, LENGTH = 3.5;
  const p0 = new THREE.Vector3(), p1 = new THREE.Vector3(), p2 = new THREE.Vector3(), q0 = new THREE.Quaternion(), q1 = new THREE.Quaternion(), qt = new THREE.Quaternion(), eul = new THREE.Euler(), ctr = new THREE.Vector3();
  let mist = 0, hello = -10;
  const seek = (s: number, time: number) => {
    S = s; camAt(s, c); craneAt(s, k); cam.position.set(c[0], c[1], c[2]); look.set(c[3], c[4], c[5]);
    vec.subVectors(look, cam.position); const L = vec.length(); cam.lookAt(look); cam.translateX(nudge.x * L * 0.012); cam.translateY(-nudge.y * L * 0.006); cam.rotateY(-nudge.x * 0.045); cam.rotateX(-nudge.y * 0.026);
    if (Math.abs(cam.fov - c[6]) > 0.001) { cam.fov = c[6]; cam.updateProjectionMatrix(); }
    env.set(c[7]); const pl = placeAt(s); if (pl.i !== placeNow) { placeNow = pl.i; bakeShadow(new THREE.Vector3(...pl.p.c), pl.p.day, pl.p.r); } env.u.uShadowAmt.value = pl.k * shade;
    places.update(s, time, env.u.uNight.value);
    const air = k[6], bob = Math.sin(time * 1.6) * 0.14 * air, g = crane.group; g.position.set(k[0], k[1] + bob, k[2]); g.rotation.set(0, 0, 0); g.rotateY(k[3]); g.rotateX(k[4]); g.rotateZ(k[5] + Math.sin(time * 0.9) * 0.08 * air); g.scale.setScalar(k[7]);
    const unfold = smooth(8.28, 8.62, s), beat = Math.sin(time * 6.2), since = time - hello, nod = since >= 0 && since < 1.6 ? Math.sin(since * 11) * Math.exp(-since * 1.8) : 0;
    // The letter turns until it is parallel to the picture, tilted a little like paper put down by hand. That way words can lie on it
    // without perspective, which matters: Firefox loses most of every letter when live text is drawn in perspective.
    if (unfold > 0) g.quaternion.slerp(q0.copy(cam.quaternion).multiply(qt.setFromEuler(eul.set(0, 0, 0.021 + Math.sin(time * 0.6) * 0.0025))), smooth(8.28, 8.54, s));
    let fold = 1 - unfold * 0.955, flap = air * (0.12 + 0.62 * beat * (0.65 + 0.35 * Math.sin(time * 0.8))) + (1 - air) * (0.16 + 0.05 * Math.sin(time * 1.4) + 0.55 * Math.max(0, nod)), ink = 1 - unfold, veilK = mist, paper = 0;
    if (intro.t !== null) {
      const t = intro.t, D = 3, sheet = (intro.px * D * Math.tan(THREE.MathUtils.degToRad(cam.fov / 2))), u = smooth(1.75, LENGTH, t), lift = smooth(0, 1.1, t);
      const f = smooth(0.12, 2.15, t); fold = f; flap = mix(0, flap, smooth(2, 2.5, t)); ink = 1; paper = 1 - smooth(0.9, 2.4, t); veilK = Math.max(mist, 1 - smooth(1.15, 3.0, t));
      p2.copy(g.position); q1.copy(g.quaternion); const size = mix(sheet, sheet * 0.86, lift);
      q0.copy(cam.quaternion).multiply(qt.setFromEuler(eul.set(-0.22 * Math.sin(lift * Math.PI), 0.5 * Math.sin(lift * Math.PI * 0.9) * lift, 0))); q0.slerp(q1, smooth(0.9, 2.3, t));
      ctr.copy(crane.center).multiplyScalar(size * (1 - f)).applyQuaternion(q0); vec.set(0, 0, -1).applyQuaternion(cam.quaternion); p0.copy(cam.position).addScaledVector(vec, D).sub(ctr);
      p1.set(-0.95, -0.35, -2.4).applyQuaternion(cam.quaternion).add(cam.position); const a = (1 - u) * (1 - u), b = 2 * u * (1 - u), d = u * u;
      g.position.set(p0.x * a + p1.x * b + p2.x * d, p0.y * a + p1.y * b + p2.y * d, p0.z * a + p1.z * b + p2.z * d); g.quaternion.slerpQuaternions(q0, q1, u); g.scale.setScalar(mix(size, k[7], u));
      if (t >= LENGTH) intro.t = null;
    }
    const near = intro.t !== null || veilK > 0.001; veil.visible = veilK > 0.001; veil.material.uniforms.uK.value = veilK; const over = intro.t !== null; crane.mesh.renderOrder = over ? 96 : 5; (crane.mesh.material as THREE.ShaderMaterial).transparent = over; void near;
    crane.pose(fold, flap); crane.uni.uInkOn.value = ink; crane.uni.uThin.value = 1 - unfold * 0.86; crane.uni.uStudio.value = Math.max(paper, unfold * 0.82); crane.uni.uCrease.value = 0.65 + paper * 2.1;
    // while the sheet is read there is no glow and no vignette: it has to look exactly like the page it takes over from
    env.u.uBloom.value *= 1 - paper; if (post) post.uClear.value = 1 - veilK;
    feedLamps(shared, places.lamps, cam.position);
  };
  /** Where the four corners of the unfolded letter are on screen, in CSS pixels: top left, top right, bottom right, bottom left. */
  const corners = (cw: number, ch: number) => { crane.group.updateMatrixWorld(true); cam.updateMatrixWorld(true); return ([[-1, 1], [1, 1], [1, -1], [-1, -1]] as const).map(([x, y]) => { vec.set(crane.center.x + x, crane.center.y + y, 0).applyMatrix4(crane.group.matrixWorld).project(cam); return [((vec.x + 1) / 2) * cw, ((1 - vec.y) / 2) * ch] as [number, number]; }); };
  const rayc = new THREE.Raycaster(), ndc = new THREE.Vector2(), vel = env.u.uPointerV.value as THREE.Vector3, ptr = env.u.uPointer.value as THREE.Vector4;
  /** What is under the pointer: a picture, the water, or nothing. */
  const pick = (x: number, y: number): { pic: Pic } | { water: [number, number] } | null => {
    rayc.setFromCamera(ndc.set(x, y), cam); const hit = rayc.intersectObjects(places.pics.list.map((p) => p.mesh), false)[0]; if (hit && hit.distance < 40) return { pic: hit.object.userData.pic as Pic };
    if (S > 3.95 && S < 4.92) { const o = rayc.ray.origin, d = rayc.ray.direction; if (d.y < -0.001) { const t = (POND.y - o.y) / d.y, px = o.x + d.x * t, pz = o.z + d.z * t; if (((px - POND.x) / (POND.rx * 1.05)) ** 2 + ((pz - POND.z) / (POND.rz * 1.05)) ** 2 < 1) return { water: [px, pz] }; } }
    return null;
  };
  /** The pointer is a breeze: petals close to it swirl along. */
  const wind = (x: number, y: number, dx: number, dy: number, dt: number) => {
    const e = 1 - Math.exp(-dt * 9); rayc.setFromCamera(ndc.set(x, y), cam); ptr.x = rayc.ray.direction.x; ptr.y = rayc.ray.direction.y; ptr.z = rayc.ray.direction.z;
    vec.set(dx, dy, 0).multiplyScalar(6).clampLength(0, 1.4).applyQuaternion(cam.quaternion); vel.lerp(vec, e); ptr.w += (Math.min(1, Math.hypot(dx, dy) * 14) - ptr.w) * (1 - Math.exp(-dt * (Math.hypot(dx, dy) > 0.002 ? 10 : 1.6)));
  };
  let last = 0;
  const render = (time: number) => {
    const dt = Math.min(0.05, Math.max(0, time - last)); last = time; env.u.uTime.value = time; if (bake) bakeStep(); else shade = Math.min(1, shade + dt * 3); cam.updateMatrixWorld(); forest.update(cam); ground.update(cam); air.update(cam, dt); gl.info.reset();
    if (S > 3.9 && S < 4.99) places.pond.mirror(gl, scene, cam, () => { ground.group.visible = false; air.petals.visible = false; branches.group.visible = false; crane.group.visible = true; }, () => { ground.group.visible = true; air.petals.visible = true; branches.group.visible = true; });
    if (post) post.render(scene, cam); else { gl.setRenderTarget(null); gl.render(scene, cam); }
  };
  /** Builds every shader and draws every place once, out of sight, so the walk never has to stop for it. */
  const warm = async (stops: number[], step: (p: number) => void) => {
    gl.setRenderTarget(post ? post.target : null); gl.compile(scene, cam); gl.setRenderTarget(null);
    // the driver builds the shaders on its own threads: count the finished ones, so the fold lines keep moving meanwhile
    for (const all = (gl.info.programs ?? []) as unknown as { isReady: () => boolean }[]; ;) { const n = all.filter((x) => x.isReady()).length; step((0.3 * n) / Math.max(1, all.length)); if (n >= all.length) break; await new Promise((r) => setTimeout(r, 16)); }
    for (const [i, s] of stops.entries()) { seek(s, 0); render(0); step(0.3 + (0.7 * (i + 1)) / stops.length); await new Promise((r) => setTimeout(r)); }
  };
  /** Milliseconds this device needs for one whole frame, waiting for the graphics chip to finish. */
  const cost = () => { const c = gl.getContext(), px = new Uint8Array(4), T: number[] = []; for (let i = 0; i < 4; i++) { const t = performance.now(); render(i * 0.016); c.readPixels(0, 0, 1, 1, c.RGBA, c.UNSIGNED_BYTE, px); T.push(performance.now() - t); } return Math.min(...T.slice(1)); };
  const dispose = () => { post?.dispose(); shadow.dispose(); places.pond.dispose(); places.pics.list.forEach((p) => { p.el?.pause(); p.el?.removeAttribute('src'); p.vt?.dispose(); }); scene.traverse((o) => { const m = o as THREE.Mesh; if (m.isMesh) { m.geometry.dispose(); [m.material].flat().forEach((x) => x.dispose()); } }); Object.values(tex).forEach((t) => t.dispose()); gl.dispose(); };
  places.pics.upload = (t) => gl.initTexture(t);
  return { warm, cost, dispose, set atOnce(v: boolean) { atOnce = v; }, gl, scene, cam, places, seek, nudge, intro, corners, pick, wind, set mist(v: number) { mist = clamp(v); }, get mist() { return mist; }, greet(t: number) { hello = t; }, LENGTH, get S() { return S; }, branches, far, env, forest, ground, air, letters, crane, post, resize, render, bakeShadow, tex, heightAt, get gate() { return gate; }, get tall() { return tall; }, plants };
};
export type World = Awaited<ReturnType<typeof createWorld>>;
