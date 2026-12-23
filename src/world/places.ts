import * as THREE from 'three';
import type { Uniforms } from './env';
import { heightAt, POND, walk } from './land';
import { createLanterns, createPictures, createPond, createStones, foldingScreen, hangingScroll, type Lamp, type Lantern, type Picture } from './sets';
import { solid } from './solid';
import { during, lanternAt } from './story';
import { clamp, mix, smooth } from './rng';

export type Pictures = { starz: Picture[]; starzPhone: Picture; kandy: Picture[]; calling: Picture; sites: Picture[]; readora: Picture; career: number };

export const createPlaces = (shared: Uniforms, tex: Record<'wood' | 'stone' | 'paper', THREE.Texture>, pic: Pictures, defines: Record<string, string | number>, q: { mirror: number }) => {
  const group = new THREE.Group(), wood = solid(shared, tex.wood, { tint: '#c9a68f', scale: 1.1, defines }), pics = createPictures(shared, tex, defines), lamps: Lamp[] = [];
  const stand = (o: THREE.Object3D, x: number, z: number, rot: number, y?: number) => { o.position.set(x, y ?? heightAt(x, z), z); o.rotation.y = rot; o.updateMatrixWorld(true); group.add(o); };

  const starz = foldingScreen(pics, wood, pic.starz, { w: 3.55, aspect: 1.62, zig: 0.36 }); stand(starz.group, 14.4, -73.6, -0.42);
  const phone = hangingScroll(pics, wood, pic.starzPhone, 1.02, 0.45); stand(phone.group, 18.9, -69.6, -0.72, heightAt(18.9, -69.6) + 3.15);
  const kandy = foldingScreen(pics, wood, pic.kandy, { w: 3.9, aspect: 1.6, zig: 0.3 }); stand(kandy.group, -5, -104.6, 0.56);
  const calling = foldingScreen(pics, wood, [pic.calling], { w: 4.1, aspect: 1.653, zig: 0 }); stand(calling.group, 27.4, -143.6, -0.86, POND.y + 0.02);

  // seven websites on one long screen that follows the bend of the path
  const len = walk.getLength(), W = 3.05, s0 = 0.655 * len, dir: number[] = [], start = new THREE.Vector3(), a0 = walk.getPointAt(s0 / len), t0 = walk.getTangentAt(s0 / len), P = new THREE.Vector3(a0.x + t0.z * 4.5, 0, a0.z - t0.x * 4.5); start.copy(P);
  for (let i = 0; i < pic.sites.length; i++) { const t = walk.getTangentAt(Math.min(0.99, (s0 + (i + 0.5) * W * 0.95) / len)); dir.push(Math.atan2(-t.z, t.x)); }
  const sites = foldingScreen(pics, wood, pic.sites, { w: W, aspect: 1.6, zig: 0.27, angles: dir, anchor: 'start' }); stand(sites.group, start.x, start.z, 0, Math.max(heightAt(start.x, start.z), heightAt(start.x - 9, start.z - 12)) - 0.02);
  const readora = hangingScroll(pics, wood, pic.readora, 1.3, 0.45); stand(readora.group, -18.2, -223.6, 0.4, heightAt(-18.2, -223.6) + 3.3);

  [starz, kandy, calling, sites].forEach((f) => f.open(1));
  const light = (c: THREE.Vector3, n: THREE.Vector3, tone: THREE.Color, reach: number) => { const l: Lamp = { p: c.clone().addScaledVector(n, 0.9).add(new THREE.Vector3(0, -0.25, 0)), reach, c: tone, k: 0 }; lamps.push(l); return l; };
  const siteLamps = sites.pics.map((p, i) => light(sites.centers[i], sites.normals[i], p.tone, 9)), rl = light(readora.pic.mesh.getWorldPosition(new THREE.Vector3()), new THREE.Vector3(0.41, 0, 0.91), new THREE.Color('#bcd0ff'), 9);
  const cl = light(calling.centers[0], calling.normals[0], calling.pics[0].tone, 7);

  // lanterns: a few by the path, then one for every step of the career
  const mk = createLanterns(shared, tex, wood, defines), all: { l: Lantern; lamp: Lamp; at: number }[] = [];
  const lantern = (x: number, z: number, at: number, scale = 1, rot = 0) => { const l = mk.make(scale); stand(l.group, x, z, rot); const lamp: Lamp = { p: l.light.clone().add(l.group.position), reach: 11, c: new THREE.Color('#ffa763'), k: 0 }; lamps.push(lamp); all.push({ l, lamp, at }); return l.group.position; };
  [[-13.1, -210.6, 5.98], [-20.6, -222.4, 6.02]].forEach(([x, z, at]) => lantern(x, z, at, 0.95, x));
  const lanternU = (i: number) => mix(0.842, 0.968, i / (pic.career - 1)), steps: THREE.Vector3[] = []; for (let i = 0; i < pic.career; i++) { const u = lanternU(i), p = walk.getPointAt(u), t = walk.getTangentAt(u), side = i % 2 ? -1 : 1; steps.push(lantern(p.x - t.z * 2.25 * side, p.z + t.x * 2.25 * side, lanternAt(i, pic.career), 1.12, Math.atan2(t.x, t.z)).clone()); }

  const pond = createPond(shared, defines, q.mirror), stones = createStones(shared, tex, defines); group.add(pond.mesh, stones.group);

  return {
    group, pics, pond, stones, starz, kandy, calling, sites, phone, readora, lamps, steps, lanternU,
    galleryStops: sites.centers.map((c, i) => ({ c: c.toArray() as [number, number, number], n: sites.normals[i].toArray() as [number, number, number] })),
    update(s: number, t: number, night: number) {
      starz.open(smooth(0, 1, during(s, 1.8, 2.1))); kandy.open(smooth(0, 1, during(s, 2.9, 3.16))); sites.open(during(s, 4.84, 5.1), 1.1);
      const lit = mix(0.98, 0.86, night); pics.list.forEach((p) => { p.u.uLit.value = lit; });
      siteLamps.forEach((l) => { l.k = night * 4.2; }); rl.k = night * 4; cl.k = 0.35;
      all.forEach(({ l, lamp, at }, i) => { const on = smooth(at - 0.034, at + 0.004, s) * (1 - smooth(8.2, 8.4, s) * 0.85), f = 0.94 + 0.06 * Math.sin(t * 7 + i * 5) * Math.sin(t * 3.1 + i); l.on.value = on * f; lamp.k = on * f * 3.4 * clamp(night + 0.15); l.halo.visible = on > 0.01; });
      phone.group.rotation.z = Math.sin(t * 0.7) * 0.018; readora.group.rotation.z = Math.sin(t * 0.6 + 1) * 0.014;
    },
  };
};
export type Places = ReturnType<typeof createPlaces>;
