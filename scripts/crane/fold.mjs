// Bar-and-hinge origami solver (after Ghassaei, Demaine & Gershenfeld 2018), run offline.
// Reads the traditional crane crease pattern, folds it from flat, records frames.
import fs from 'node:fs';
const svg = fs.readFileSync(process.argv[2] ?? 'traditionalCrane.svg', 'utf8');
const segs = [];
const attr = (t, n) => { const m = t.match(new RegExp('(?:^|\\s)' + n + '="([^"]*)"')); return m && m[1]; };
for (const t of svg.match(/<rect[^>]*>/g) ?? []) {
  const [x, y, w, h] = ['x', 'y', 'width', 'height'].map(n => +attr(t, n));
  const p = [[x, y], [x + w, y], [x + w, y + h], [x, y + h]];
  for (let i = 0; i < 4; i++) segs.push({ a: p[i], b: p[(i + 1) % 4], k: 'B', ang: 0 });
}
const kinds = { '#0000FF': 'V', '#FF0000': 'M', '#000000': 'B', '#FFFF00': 'F', '#FFF200': 'F' };
for (const t of svg.match(/<line[^>]*>/g) ?? []) {
  const c = (attr(t, 'stroke') ?? '#000000').toUpperCase(), op = attr(t, 'opacity');
  segs.push({ a: [+attr(t, 'x1'), +attr(t, 'y1')], b: [+attr(t, 'x2'), +attr(t, 'y2')], k: kinds[c] ?? c, ang: (op == null ? 1 : +op) * Math.PI });
}
const xs = segs.flatMap(s => [s.a[0], s.b[0]]), ys = segs.flatMap(s => [s.a[1], s.b[1]]);
const x0 = Math.min(...xs), y0 = Math.min(...ys), size = Math.max(...xs) - x0;
for (const s of segs) for (const e of ['a', 'b']) s[e] = [(s[e][0] - x0) / size * 2 - 1, 1 - (s[e][1] - y0) / size * 2];
console.log('segments', segs.length, 'kinds', segs.reduce((o, s) => (o[s.k] = (o[s.k] ?? 0) + 1, o), {}));

// --- planar graph: merge points, split at crossings and T-junctions
const EPS = 0.004, V = [];
const vid = p => { let i = V.findIndex(v => Math.hypot(v[0] - p[0], v[1] - p[1]) < EPS); if (i < 0) { i = V.length; V.push([...p]); } return i; };
for (const s of segs) { s.i = vid(s.a); s.j = vid(s.b); }
const cross = (a, b, c, d) => { const r = [b[0] - a[0], b[1] - a[1]], q = [d[0] - c[0], d[1] - c[1]], z = r[0] * q[1] - r[1] * q[0]; if (Math.abs(z) < 1e-9) return null; const t = ((c[0] - a[0]) * q[1] - (c[1] - a[1]) * q[0]) / z, u = ((c[0] - a[0]) * r[1] - (c[1] - a[1]) * r[0]) / z; return t > 0.002 && t < 0.998 && u > 0.002 && u < 0.998 ? [a[0] + t * r[0], a[1] + t * r[1]] : null; };
for (let a = 0; a < segs.length; a++) for (let b = a + 1; b < segs.length; b++) { const p = cross(V[segs[a].i], V[segs[a].j], V[segs[b].i], V[segs[b].j]); if (p) vid(p); }
const E = new Map();
for (const s of segs) {
  const A = V[s.i], B = V[s.j], d = [B[0] - A[0], B[1] - A[1]], L = Math.hypot(...d); if (L < EPS) continue;
  const on = V.map((v, k) => { const t = ((v[0] - A[0]) * d[0] + (v[1] - A[1]) * d[1]) / L / L, h = Math.abs((v[0] - A[0]) * d[1] - (v[1] - A[1]) * d[0]) / L; return h < EPS && t > -1e-6 && t < 1 + 1e-6 ? [t, k] : null; }).filter(Boolean).sort((p, q) => p[0] - q[0]);
  for (let k = 1; k < on.length; k++) { const i = on[k - 1][1], j = on[k][1]; if (i === j) continue; const key = Math.min(i, j) + '_' + Math.max(i, j), old = E.get(key); if (!old || (old.k === 'F' && s.k !== 'F') || s.k === 'B') E.set(key, { i: Math.min(i, j), j: Math.max(i, j), k: s.k, ang: s.ang }); }
}
// --- faces by walking half-edges
const nb = V.map(() => []);
for (const e of E.values()) { nb[e.i].push(e.j); nb[e.j].push(e.i); }
nb.forEach((n, i) => n.sort((a, b) => Math.atan2(V[a][1] - V[i][1], V[a][0] - V[i][0]) - Math.atan2(V[b][1] - V[i][1], V[b][0] - V[i][0])));
const seen = new Set(), faces = [];
nb.forEach((n, i) => n.forEach(j => {
  if (seen.has(i + '>' + j)) return;
  const f = []; let a = i, b = j;
  while (!seen.has(a + '>' + b)) { seen.add(a + '>' + b); f.push(a); const r = nb[b]; const c = r[(r.indexOf(a) - 1 + r.length) % r.length]; a = b; b = c; }
  let area = 0; f.forEach((v, k) => { const p = V[v], q = V[f[(k + 1) % f.length]]; area += p[0] * q[1] - p[1] * q[0]; });
  if (area > 1e-7) faces.push(f);
}));
// --- triangulate (ear clipping by best shape), new edges are flat facet creases
const tri = [];
const quality = (a, b, c) => { const l = [[a, b], [b, c], [c, a]].map(([p, q]) => Math.hypot(V[p][0] - V[q][0], V[p][1] - V[q][1])); const ar = ((V[b][0] - V[a][0]) * (V[c][1] - V[a][1]) - (V[b][1] - V[a][1]) * (V[c][0] - V[a][0])) / 2; return ar <= 1e-7 ? -1 : ar / (l[0] ** 2 + l[1] ** 2 + l[2] ** 2); };
for (const f0 of faces) {
  const f = [...f0];
  while (f.length > 3) {
    let best = -1, bi = 0;
    f.forEach((b, k) => { const a = f[(k - 1 + f.length) % f.length], c = f[(k + 1) % f.length]; let q = quality(a, b, c); if (q < 0) return; for (const o of f) if (o !== a && o !== b && o !== c) { const s = (p, q2, r) => (V[q2][0] - V[p][0]) * (V[r][1] - V[p][1]) - (V[q2][1] - V[p][1]) * (V[r][0] - V[p][0]); if (s(a, b, o) > -1e-9 && s(b, c, o) > -1e-9 && s(c, a, o) > -1e-9) q = -1; } if (q > best) { best = q; bi = k; } });
    const a = f[(bi - 1 + f.length) % f.length], b = f[bi], c = f[(bi + 1) % f.length];
    tri.push([a, b, c]); const key = Math.min(a, c) + '_' + Math.max(a, c); if (!E.has(key)) E.set(key, { i: Math.min(a, c), j: Math.max(a, c), k: 'F', ang: 0 }); f.splice(bi, 1);
  }
  tri.push(f);
}
const edges = [...E.values()], used = new Set(tri.flat());
console.log('verts', V.length, 'used', used.size, 'edges', edges.length, 'faces', faces.length, 'tris', tri.length, 'euler', V.length - edges.length + tri.length);

// --- solver
const N = V.length, P = new Float64Array(N * 3), Vel = new Float64Array(N * 3), F = new Float64Array(N * 3);
V.forEach((v, i) => { P[i * 3] = v[0]; P[i * 3 + 1] = v[1]; P[i * 3 + 2] = 0; });
const EA = 20, KF = 0.7, KP = 0.7, KA = 0.2, ZETA = 0.45;
const bars = edges.map(e => { const l = Math.hypot(V[e.i][0] - V[e.j][0], V[e.i][1] - V[e.j][1]); return { i: e.i, j: e.j, l, k: EA / l, c: 2 * ZETA * Math.sqrt(EA / l) }; });
const hinges = [];
for (const e of edges) {
  const t = tri.filter(f => f.includes(e.i) && f.includes(e.j)); if (t.length !== 2) continue;
  // order so that triangle 1 is (i, j, a) counter-clockwise
  let [f1, f2] = t; const dir = f => { const k = f.indexOf(e.i); return f[(k + 1) % 3] === e.j; };
  if (!dir(f1)) [f1, f2] = [f2, f1];
  const a = f1.find(v => v !== e.i && v !== e.j), b = f2.find(v => v !== e.i && v !== e.j);
  const l = Math.hypot(V[e.i][0] - V[e.j][0], V[e.i][1] - V[e.j][1]);
  hinges.push({ i: e.i, j: e.j, a, b, k: l * (e.k === 'F' ? KP : KF), goal: e.k === 'V' ? e.ang : e.k === 'M' ? -e.ang : 0, type: e.k, last: 0 });
}
const ang = (p, q, r) => { const u = [0, 1, 2].map(k => P[q * 3 + k] - P[p * 3 + k]), w = [0, 1, 2].map(k => P[r * 3 + k] - P[p * 3 + k]); const d = (u[0] * w[0] + u[1] * w[1] + u[2] * w[2]) / Math.hypot(...u) / Math.hypot(...w); return Math.acos(Math.max(-1, Math.min(1, d))); };
const rest = tri.map(t => [ang(t[0], t[1], t[2]), ang(t[1], t[2], t[0]), ang(t[2], t[0], t[1])]);
const dt = 0.9 / (2 * Math.PI * Math.sqrt(Math.max(...bars.map(b => b.k))));
const sub = (o, p, q) => { o[0] = P[p * 3] - P[q * 3]; o[1] = P[p * 3 + 1] - P[q * 3 + 1]; o[2] = P[p * 3 + 2] - P[q * 3 + 2]; };
const cr = (o, a, b) => { const x = a[1] * b[2] - a[2] * b[1], y = a[2] * b[0] - a[0] * b[2], z = a[0] * b[1] - a[1] * b[0]; o[0] = x; o[1] = y; o[2] = z; };
const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2], len = a => Math.sqrt(dot(a, a));
const e0 = [0, 0, 0], u1 = [0, 0, 0], u2 = [0, 0, 0], n1 = [0, 0, 0], n2 = [0, 0, 0], tmp = [0, 0, 0];
export function step(fold, goals) {
  F.fill(0);
  for (const b of bars) {
    const i = b.i * 3, j = b.j * 3, dx = P[i] - P[j], dy = P[i + 1] - P[j + 1], dz = P[i + 2] - P[j + 2], l = Math.sqrt(dx * dx + dy * dy + dz * dz), f = -b.k * (l - b.l) / l;
    const cx = b.c * (Vel[j] - Vel[i]), cy = b.c * (Vel[j + 1] - Vel[i + 1]), cz = b.c * (Vel[j + 2] - Vel[i + 2]);
    F[i] += f * dx + cx; F[i + 1] += f * dy + cy; F[i + 2] += f * dz + cz; F[j] -= f * dx + cx; F[j + 1] -= f * dy + cy; F[j + 2] -= f * dz + cz;
  }
  hinges.forEach((h, hi) => {
    sub(e0, h.j, h.i); sub(u1, h.a, h.i); sub(u2, h.b, h.i); const L = len(e0);
    cr(n1, e0, u1); cr(n2, u2, e0); const A1 = len(n1), A2 = len(n2); if (A1 < 1e-9 || A2 < 1e-9) return;
    for (let k = 0; k < 3; k++) { n1[k] /= A1; n2[k] /= A2; }
    cr(tmp, n1, n2); let th = Math.atan2(-dot(tmp, e0) / L, dot(n1, n2)); // + is valley (both flaps toward +z)
    let d = th - h.last; if (d < -5) d += Math.PI * 2; else if (d > 5) d -= Math.PI * 2; th = h.last + d; h.last = th;
    const goal = (goals ? goals[hi] : h.goal) * fold, m = -h.k * (th - goal) * -1; // sign folded into gradient below
    const h1 = A1 / L, h2 = A2 / L, s1 = dot(u1, e0) / L / L, s2 = dot(u2, e0) / L / L, f = -m;
    for (let k = 0; k < 3; k++) {
      const g1 = n1[k] / h1, g2 = n2[k] / h2;
      F[h.a * 3 + k] += f * g1; F[h.b * 3 + k] += f * g2;
      F[h.i * 3 + k] += f * (-(1 - s1) * g1 - (1 - s2) * g2); F[h.j * 3 + k] += f * (-s1 * g1 - s2 * g2);
    }
  });
  tri.forEach((t, ti) => {
    for (let c = 0; c < 3; c++) {
      const p = t[c], q = t[(c + 1) % 3], r = t[(c + 2) % 3]; sub(u1, q, p); sub(u2, r, p); cr(n1, u1, u2); const A = len(n1); if (A < 1e-9) return; for (let k = 0; k < 3; k++) n1[k] /= A;
      const lq = dot(u1, u1), lr = dot(u2, u2), a = Math.acos(Math.max(-1, Math.min(1, dot(u1, u2) / Math.sqrt(lq * lr)))), f = -KA * (a - rest[ti][c]);
      cr(tmp, n1, u1); const gq = [-tmp[0] / lq, -tmp[1] / lq, -tmp[2] / lq]; cr(tmp, n1, u2); const gr = [tmp[0] / lr, tmp[1] / lr, tmp[2] / lr];
      for (let k = 0; k < 3; k++) { F[q * 3 + k] += f * gq[k]; F[r * 3 + k] += f * gr[k]; F[p * 3 + k] -= f * (gq[k] + gr[k]); }
    }
  });
  for (let i = 0; i < N * 3; i++) { Vel[i] += F[i] * dt; P[i] += Vel[i] * dt; }
}
export const strain = () => bars.reduce((s, b) => s + Math.abs(Math.hypot(P[b.i * 3] - P[b.j * 3], P[b.i * 3 + 1] - P[b.j * 3 + 1], P[b.i * 3 + 2] - P[b.j * 3 + 2]) / b.l - 1), 0) / bars.length;
export { P, Vel, V, tri, edges, hinges, bars, N, dt };
