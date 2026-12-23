import fs from 'node:fs';
const m = await import('./fold.mjs');
const { P, V, tri, hinges, step, strain, N } = m;
const FR = 40, SUB = +(process.argv[3] ?? 900), frames = [];
const snap = () => { const c = [0, 0, 0]; for (let i = 0; i < N; i++) for (let k = 0; k < 3; k++) c[k] += P[i * 3 + k] / N; frames.push(Array.from(P, (v, i) => +(v - c[i % 3]).toFixed(5))); };
snap(); const t0 = Date.now(); const TOP = 0.985;
for (let f = 1; f <= FR; f++) { for (let s = 0; s < SUB; s++) step(TOP * (f - 1 + s / SUB) / FR); snap(); if (f % 8 === 0) console.log(f, 'strain', (strain() * 100).toFixed(2) + '%', P.some(Number.isNaN) ? 'NaN' : ''); }
for (let s = 0; s < 9000; s++) step(TOP); snap(); console.log('settled strain', (strain() * 100).toFixed(2) + '%', Date.now() - t0, 'ms');
fs.writeFileSync('frames.json', JSON.stringify({ uv: V, tri, hinges: hinges.map(h => ({ i: h.i, j: h.j, a: h.a, b: h.b, goal: h.goal, t: h.type, now: h.last })), frames }));
