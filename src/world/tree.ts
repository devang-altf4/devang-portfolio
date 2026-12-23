import * as THREE from 'three';
import { clamp, mix, rng, smooth, type Rng } from './rng';

/** Grows one cherry tree: a flared, twisting trunk, limbs that arch out and droop, blossoms in puffs along them. */
type Limb = { p: THREE.Vector3[]; r: number[]; level: number };
export type TreeSpec = { bark: THREE.BufferGeometry; barkLow: THREE.BufferGeometry; cards: Card[]; };
export type Card = { p: THREE.Vector3; n: THREE.Vector3; size: number; ao: number; rot: number; cell: number; tint: number };

const UP = new THREE.Vector3(0, 1, 0);

const grow = (r: Rng, start: THREE.Vector3, dir: THREE.Vector3, len: number, r0: number, r1: number, level: number, tropism: number, wig: number, aim?: THREE.Vector3): Limb => {
  const n = [9, 9, 6, 4][level], p = [start.clone()], rad = [r0], d = dir.clone().normalize(), at = start.clone(), bend = new THREE.Vector3(r() - 0.5, r() - 0.5, r() - 0.5).multiplyScalar(wig);
  for (let i = 1; i <= n; i++) {
    const t = i / n;
    if (r() < 0.45) bend.set(r() - 0.5, (r() - 0.5) * 0.7, r() - 0.5).multiplyScalar(wig);
    if (aim && t < 0.45) d.lerp(aim, 0.42);
    d.add(aim && t < 0.3 ? bend.clone().multiplyScalar(0.3) : bend).addScaledVector(UP, tropism * (level === 1 ? mix(0.5, -1.15, t) : 1)).normalize();
    at.addScaledVector(d, len / n); p.push(at.clone()); rad.push(mix(r0, r1, Math.pow(t, 0.75)));
  }
  return { p, r: rad, level };
};

const tube = (l: Limb, sides: number, seed: number, out: { pos: number[]; nor: number[]; uv: number[]; idx: number[]; ao: number[] }) => {
  const base = out.pos.length / 3, rings = l.p.length, T = new THREE.Vector3(), N = new THREE.Vector3(1, 0, 0), B = new THREE.Vector3(), v = new THREE.Vector3(), P: THREE.Vector3[] = [];
  let run = 0; const repeat = l.level === 0 ? 3 : l.level === 1 ? 2 : 1;
  for (let i = 0; i < rings; i++) {
    T.subVectors(l.p[Math.min(rings - 1, i + 1)], l.p[Math.max(0, i - 1)]).normalize();
    N.addScaledVector(T, -N.dot(T)).normalize(); B.crossVectors(T, N);
    if (i) run += l.p[i].distanceTo(l.p[i - 1]);
    for (let j = 0; j <= sides; j++) {
      const a = (j / sides) * Math.PI * 2; let q = l.r[i];
      if (l.level === 0) { const y = l.p[i].y; q *= 1 + Math.exp(-Math.max(0, y) * 2.6) * (0.55 + 0.42 * Math.cos(a * 5 + seed)) + 0.1 * Math.sin(a * 3 + y * 1.7 + seed) + 0.05 * Math.sin(a * 7 - y * 2.3); }
      else if (l.level === 1) q *= 1 + 0.08 * Math.sin(a * 2 + run * 1.9 + seed) + 0.05 * Math.sin(a * 5 + run * 3.1);
      v.copy(l.p[i]).addScaledVector(N, Math.cos(a) * q).addScaledVector(B, Math.sin(a) * q); P.push(v.clone());
      out.pos.push(v.x, v.y, v.z); out.uv.push((j / sides) * repeat, run * (l.level === 0 ? 0.55 : 0.8)); out.ao.push(l.level === 0 ? smooth(-0.1, 1.1, l.p[i].y) : 1 + smooth(0.09, 0.02, l.r[i]));
    }
  }
  const w = sides + 1, du = new THREE.Vector3(), dv = new THREE.Vector3();
  for (let i = 0; i < rings; i++) for (let j = 0; j <= sides; j++) {
    const jp = (j + 1) % sides, jm = (j - 1 + sides) % sides;
    du.subVectors(P[i * w + jp], P[i * w + jm]); dv.subVectors(P[Math.min(rings - 1, i + 1) * w + (j % sides)], P[Math.max(0, i - 1) * w + (j % sides)]);
    du.cross(dv).normalize(); out.nor.push(du.x, du.y, du.z);
    if (i < rings - 1 && j < sides) { const a = base + i * w + j; out.idx.push(a, a + 1, a + w, a + 1, a + w + 1, a + w); }
  }
};

const geometry = (limbs: Limb[], sides: number[], maxLevel: number, seed: number) => {
  const o = { pos: [] as number[], nor: [] as number[], uv: [] as number[], idx: [] as number[], ao: [] as number[] };
  for (const l of limbs) if (l.level <= maxLevel) tube(l, sides[l.level], seed, o);
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(o.pos, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(o.nor, 3));
  g.setAttribute('uv', new THREE.Float32BufferAttribute(o.uv, 2)); g.setAttribute('aAo', new THREE.Float32BufferAttribute(o.ao, 1)); g.setIndex(o.idx);
  return g;
};

export const growTree = (seed: number, opt: { lean?: number; spread?: number; height?: number } = {}): TreeSpec => {
  const r = rng(seed), lean = opt.lean ?? 0.16, spread = opt.spread ?? 1, H = opt.height ?? 1, limbs: Limb[] = [], puffs: { c: THREE.Vector3; r: number; k: number }[] = [];
  const trunkLen = (2.1 + r() * 0.7) * H, la = r() * 6.28;
  const trunk = grow(r, new THREE.Vector3(0, -0.35, 0), new THREE.Vector3(Math.cos(la) * lean, 1, Math.sin(la) * lean), trunkLen + 0.35, 0.47 + r() * 0.1, 0.35, 0, 0.02, 0.26);
  limbs.push(trunk);
  const count = 5, turn = r() * 6.28;
  for (let i = 0; i < count; i++) {
    const from = i < 2 ? trunk.p.length - 3 : trunk.p.length - 1, a = turn + (i / count) * Math.PI * 2 + (r() - 0.5) * 0.55, tilt = mix(0.62, 1.0, r()) * (i === 4 ? 0.35 : 1);
    const dir = new THREE.Vector3(Math.cos(a) * Math.sin(tilt), Math.cos(tilt), Math.sin(a) * Math.sin(tilt));
    const along = trunk.p[from].clone().sub(trunk.p[from - 1]).normalize(), start = trunk.p[from].clone().addScaledVector(along, -0.12);
    const limb = grow(r, start, along.clone().multiplyScalar(0.8).addScaledVector(dir, 0.6), (5.2 + r() * 1.6) * spread * (i === 4 ? 0.66 : 1), 0.31 - (i > 2 ? 0.05 : 0), 0.05, 1, 0.085, 0.42, dir); limbs.push(limb);
    for (let k = 0; k < 5; k++) {
      const t = 0.36 + (k / 5) * 0.63, idx = Math.min(limb.p.length - 2, Math.floor(t * (limb.p.length - 1))), tan = limb.p[idx + 1].clone().sub(limb.p[idx]).normalize();
      const side = new THREE.Vector3().crossVectors(tan, UP).normalize().multiplyScalar(k % 2 ? 1 : -1), d2 = tan.clone().multiplyScalar(0.62).addScaledVector(side, 0.8).addScaledVector(UP, 0.2 + r() * 0.5);
      const sub = grow(r, limb.p[idx].clone(), d2, (1.5 + r() * 1.2) * spread * mix(1.1, 0.7, t), limb.r[idx] * 0.52, 0.022, 2, -0.02, 0.42); limbs.push(sub);
      for (let m = 0; m < 2; m++) {
        const j = 2 + m * 2, tn = sub.p[j].clone().sub(sub.p[j - 1]).normalize(), s2 = new THREE.Vector3().crossVectors(tn, UP).normalize().multiplyScalar(m ? 1 : -1);
        const twig = grow(r, sub.p[j].clone(), tn.multiplyScalar(0.6).addScaledVector(s2, 0.8).addScaledVector(UP, r() * 0.5 - 0.05), 0.75 + r() * 0.6, sub.r[j] * 0.6, 0.012, 3, -0.04, 0.4); limbs.push(twig);
        if (r() < 0.86) puffs.push({ c: twig.p[3].clone().addScaledVector(UP, 0.2), r: 0.42 + r() * r() * 0.62, k: 1 });
      }
      if (r() < 0.55) puffs.push({ c: sub.p[3].clone().addScaledVector(UP, 0.46), r: 0.45 + r() * 0.4, k: 0.9 });
      puffs.push({ c: sub.p[6].clone().addScaledVector(UP, 0.22), r: 0.5 + r() * 0.55, k: 1 });
    }
    const end = limb.p[limb.p.length - 1]; puffs.push({ c: end.clone(), r: 0.75, k: 1.1 }, { c: limb.p[7].clone().addScaledVector(UP, 0.42), r: 0.8, k: 1 }, { c: limb.p[5].clone().addScaledVector(UP, 0.6), r: 0.62, k: 0.7 });
  }
  const mid = new THREE.Vector3(); puffs.forEach((p) => mid.add(p.c)); mid.multiplyScalar(1 / puffs.length);
  const ext = new THREE.Vector3(1, 1, 1); puffs.forEach((p) => { ext.x = Math.max(ext.x, Math.abs(p.c.x - mid.x)); ext.y = Math.max(ext.y, Math.abs(p.c.y - mid.y)); ext.z = Math.max(ext.z, Math.abs(p.c.z - mid.z)); });
  const cards: Card[] = [];
  for (const f of puffs) {
    const n = Math.max(7, Math.round(30 * f.k * Math.pow(f.r / 0.72, 1.7))), tint = r();
    for (let i = 0; i < n; i++) {
      const y = 1 - (2 * (i + 0.5)) / n, a = i * 2.39996 + tint * 6, q = Math.sqrt(1 - y * y), rad = f.r * (0.5 + r() * 0.72); if (y < -0.25 && r() < 0.45) continue;
      const o = new THREE.Vector3(Math.cos(a) * q * 1.12, y * 0.62, Math.sin(a) * q * 1.12), p = f.c.clone().addScaledVector(o, rad);
      const e = new THREE.Vector3((p.x - mid.x) / (ext.x + 0.7), (p.y - mid.y) / (ext.y + 0.7), (p.z - mid.z) / (ext.z + 0.7)), out = clamp(e.length());
      const nor = o.clone().normalize().multiplyScalar(0.75).add(e.clone().setY(e.y * 0.8 + 0.12).multiplyScalar(0.8)).normalize();
      const edge = r(); cards.push({ p, n: nor, size: 0.25 + r() * 0.15, ao: clamp(0.22 + 0.62 * smooth(0.25, 1, out) + 0.2 * y), rot: r() * 6.28, cell: edge < 0.4 ? 0 : edge < 0.86 ? 1 : edge < 0.93 ? 2 : 3, tint });
    }
  }
  for (let i = cards.length - 1; i > 0; i--) { const j = Math.floor(r() * (i + 1)); [cards[i], cards[j]] = [cards[j], cards[i]]; }
  // the first cards in the list stand in for the whole tree far away, so they get the ragged pictures
  cards.forEach((c, i) => { if (i < cards.length * 0.16 && r() < 0.8) c.cell = 1; });
  return { bark: geometry(limbs, [16, 10, 6, 4], 2, seed), barkLow: geometry(limbs, [7, 5, 3, 3], 1, seed), cards };
};

/** Cards are view-facing quads. They are shuffled, so drawing only the first part of the list is a level of detail. */
export const cardGeometry = (cards: Card[], keep: number) => {
  const n = Math.max(1, Math.floor(cards.length * keep)), pos = new Float32Array(n * 12), nor = new Float32Array(n * 12), cor = new Float32Array(n * 8), dat = new Float32Array(n * 16), idx = new Uint16Array(n * 6);
  const C = [-1, -1, 1, -1, 1, 1, -1, 1];
  for (let i = 0; i < n; i++) {
    const c = cards[i];
    for (let k = 0; k < 4; k++) {
      const v = i * 4 + k; pos.set([c.p.x, c.p.y, c.p.z], v * 3); nor.set([c.n.x, c.n.y, c.n.z], v * 3); cor.set([C[k * 2], C[k * 2 + 1]], v * 2);
      dat.set([c.size, i / cards.length, c.rot, c.cell + Math.min(0.99, c.ao) * 0.999], v * 4);
    }
    idx.set([0, 1, 2, 0, 2, 3].map((q) => q + i * 4), i * 6);
  }
  const g = new THREE.InstancedBufferGeometry();
  g.setAttribute('position', new THREE.BufferAttribute(pos, 3)); g.setAttribute('normal', new THREE.BufferAttribute(nor, 3)); g.setAttribute('aCorner', new THREE.BufferAttribute(cor, 2)); g.setAttribute('aData', new THREE.BufferAttribute(dat, 4));
  g.setIndex(new THREE.BufferAttribute(idx, 1));
  return g;
};
