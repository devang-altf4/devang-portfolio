import * as THREE from 'three';
import { COMMON, FOG, LIGHT, OUTPUT } from './glsl';
import type { Uniforms } from './env';
import glyphData from './data/glyphs.json';
import craneData from './data/crane.json';
import { drawCreases } from './creases';
import { clamp, smooth } from './rng';

/** White paper is Devang's: the giant name, the crane and every sheet share this one material. */
const PAPER_F = /* glsl */ `
uniform sampler2D uPaper, uInk; uniform float uInkOn, uThin, uGlowIn, uAlpha, uCrease, uKey, uStudio; varying vec2 vUv; varying vec3 vW, vN, vL; varying float vSh;
void main(){
  vec3 v = normalize(cameraPosition - vW), n = normalize(vN); 
#ifdef FLAT
  n = normalize(cross(dFdx(vW), dFdy(vW)));
#endif
  float face = sign(dot(n, v)); n *= face;
  vec3 alb = vec3(.93, .915, .895); float crease = 0.;
#ifdef FACET
  // the sculpture is folded from large sheets: soft facets and a fine crease where they meet
  vec2 q = abs(vN.z) > .5 ? vL.xy : abs(vN.x) > abs(vN.y) ? vL.zy : vL.xz; vec2 s = q * .5 + .13; float k = floor(s.x) + floor(s.y); vec2 fr = fract(s); float up = step(mod(k, 2.) > .5 ? 1. - fr.x : fr.x, fr.y);
  float id = hash2(floor(s) + up * 17.3 + 2.); vec3 tilt = vec3(id - .5, hash1(id * 91.) - .5, hash1(id * 37.) - .5); n = normalize(n + tilt * .24);
  float dg = abs((mod(k, 2.) > .5 ? 1. - fr.x : fr.x) - fr.y) * .7071; vec2 e = min(fr, 1. - fr); float m = min(dg, min(e.x, e.y)), w = fwidth(s.x) + fwidth(s.y);
  crease = (1. - smoothstep(0., .012 + w, m)) * smoothstep(.25, .02, w);
  alb *= (.965 + .07 * texture2D(uPaper, q * .33).r) * 1.24; // the name has to win against a pink forest
#else
  alb *= .95 + .1 * texture2D(uPaper, vUv * 1.7).r;
  // red holds the printing, green the fold lines, so the sheet can lose its words and keep its memory of the crane
  vec2 tx = texture2D(uInk, vUv).rg; float cr = clamp(tx.r - tx.g, 0., 1.);
  alb = mix(alb, alb * pow(vec3(tx.r), vec3(2.2)), uInkOn * (face < 0. ? .28 : 1.)); alb *= 1. - cr * uCrease * vec3(.34, .39, .33); // the canvas holds screen colours, light needs linear ones
#endif
  float sh = vSh; 
#ifdef FACET
  sh = sunShadow(vW + n * .12);
#endif
  float ndl = max(dot(n, uSunDir), 0.), thru = max(-dot(n, uSunDir), 0.) * uThin;
  vec3 amb = mix(uGndAmb * 1.5, uSkyAmb * 1.15, n.y * .5 + .5) + uFogCol * .3;
  float base = 1.;
#ifdef FACET
  base = mix(.62, 1., smoothstep(0., 1.6, vL.y));
#endif
#ifndef FACET
  amb *= 1. + uKey * dot(mat3(viewMatrix) * n, vec3(-.5, .62, .24)); // a soft studio light from the upper left keeps every fold readable
#endif
  vec3 c = alb * (uSunCol * (ndl * .82 + thru * .62) * sh + amb * base + lamps(vW, n, .4) * .34); c *= 1. - crease * .07; c += alb * uGlowIn;
#ifndef FACET
  { vec3 vn = mat3(viewMatrix) * n; c = mix(c, alb * vec3(1.32, 1.3, 1.3) * (.7 + .6 * dot(vn, normalize(vec3(-.45, .62, .64)))), uStudio); } // evenly lit, so what is printed on it can be read
#endif
#ifdef FACET
  gl_FragColor = finish(mix(c, applyFog(c, vW), .42), uAlpha);
#else
  gl_FragColor = finish(applyFog(c, vW), uAlpha);
#endif
}`;
const BODY_V = /* glsl */ `varying vec2 vUv; varying vec3 vW, vN, vL; varying float vSh; void main(){ vUv = uv; vL = position; vec4 w = modelMatrix * vec4(position, 1.); vW = w.xyz; vN = mat3(modelMatrix) * normal; vSh = 1.; gl_Position = projectionMatrix * viewMatrix * w; }`;
export const DEPTH_F = `void main(){ gl_FragColor = vec4(gl_FragCoord.z, gl_FragCoord.z * gl_FragCoord.z, 0., 1.); }`;
export const depthMat = () => new THREE.ShaderMaterial({ vertexShader: 'void main(){ gl_Position = projectionMatrix * viewMatrix * modelMatrix * vec4(position, 1.); }', fragmentShader: DEPTH_F, side: THREE.DoubleSide });

type Glyphs = { glyphs: Record<string, { w: number; c: (string | number)[] }>; kern: Record<string, number> };
const { glyphs, kern } = glyphData as unknown as Glyphs;
const glyphShapes = (ch: string) => {
  const p = new THREE.ShapePath(), c = glyphs[ch].c; let i = 0; const n = () => c[i++] as number;
  while (i < c.length) { const k = c[i++]; if (k === 'M') p.moveTo(n(), n()); else if (k === 'L') p.lineTo(n(), n()); else if (k === 'Q') p.quadraticCurveTo(n(), n(), n(), n()); else if (k === 'C') p.bezierCurveTo(n(), n(), n(), n(), n(), n()); }
  return p.toShapes();
};

export const LETTER = { size: 5.7, depth: 1.5, z: -16 };
export const createLetters = (shared: Uniforms, paper: THREE.Texture, defines: Record<string, string | number>) => {
  const group = new THREE.Group(), mat = new THREE.ShaderMaterial({ uniforms: { ...shared, uPaper: { value: paper }, uInk: { value: null }, uInkOn: { value: 0 }, uThin: { value: 0 }, uGlowIn: { value: 0 }, uAlpha: { value: 1 }, uCrease: { value: 0 }, uKey: { value: 0 }, uStudio: { value: 0 } }, vertexShader: BODY_V, fragmentShader: COMMON + LIGHT + FOG + OUTPUT + PAPER_F, defines: { ...defines, FACET: 1 } }), dm = depthMat();
  const meshes = [...'DEVANG'].map((ch) => {
    const g = new THREE.ExtrudeGeometry(glyphShapes(ch), { depth: LETTER.depth / LETTER.size, bevelEnabled: true, bevelThickness: 0.008, bevelSize: 0.007, bevelSegments: 2, curveSegments: 10 }); g.scale(LETTER.size, LETTER.size, LETTER.size); g.translate(0, 0, -LETTER.depth / 2);
    const m = new THREE.Mesh(g, mat); m.userData.shadow = dm; m.renderOrder = 1; group.add(m); return m;
  });
  const track = 0.022;
  /** One row on wide screens; DEV above ANG on tall ones. Returns the middle of the hole in the A, which the crane flies through. */
  const layout = (tall: boolean, k = 1) => {
    const rows = tall ? ['DEV', 'ANG'] : ['DEVANG'], S = LETTER.size * k; let m = 0; const gate = new THREE.Vector3(); group.scale.set(k, k, 1);
    rows.forEach((row, ri) => {
      const w = [...row].reduce((s, ch, i) => s + glyphs[ch].w + (i ? (kern[row[i - 1] + ch] ?? 0) + track : 0), 0); let x = -w / 2;
      [...row].forEach((ch, i) => { if (i) x += (kern[row[i - 1] + ch] ?? 0) + track; meshes[m++].position.set(x * LETTER.size, (rows.length - 1 - ri) * LETTER.size * 0.775 - 0.12, LETTER.z); if (ch === 'A') gate.set((x + 0.46) * S, 0.395 * S - 0.12, LETTER.z); x += glyphs[ch].w; });
    });
    return gate;
  };
  return { group, meshes, layout, mat };
};

/** The crane: a square sheet folded along the traditional crease pattern, solved offline as paper physics (scripts/crane). */
const C = craneData as { verts: number; frames: number; at: number[]; scale: number; pose: [number, number, number, number]; uv: number[]; tri: number[]; pos: string };
const CRANE_V = /* glsl */ `attribute vec3 aP; varying vec2 vUv; varying vec3 vW, vN, vL; varying float vSh; void main(){ vUv = uv; vL = position; vec4 w = modelMatrix * vec4(position, 1.); vW = w.xyz; vN = mat3(modelMatrix) * normal; vSh = sunShadow(modelMatrix[3].xyz); gl_Position = projectionMatrix * viewMatrix * w; }`;
export const createCrane = (shared: Uniforms, paper: THREE.Texture, ink: THREE.Texture, defines: Record<string, string | number>) => {
  const raw = Uint8Array.from(atob(C.pos), (c) => c.charCodeAt(0)), q = new Int16Array(raw.buffer), k = C.scale / 32767, tris = C.tri.length;
  const pos = new Float32Array(tris * 3), uv = new Float32Array(tris * 2), v = new Float32Array(C.verts * 3), geo = new THREE.BufferGeometry();
  C.tri.forEach((i, j) => { uv[j * 2] = C.uv[i * 2]; uv[j * 2 + 1] = C.uv[i * 2 + 1]; });
  geo.setAttribute('position', new THREE.BufferAttribute(pos, 3).setUsage(THREE.DynamicDrawUsage)); geo.setAttribute('normal', new THREE.BufferAttribute(new Float32Array(tris * 3).fill(1), 3)); geo.setAttribute('uv', new THREE.BufferAttribute(uv, 2));
  const uni: Uniforms = { ...shared, uPaper: { value: paper }, uInk: { value: ink }, uInkOn: { value: 1 }, uThin: { value: 1 }, uGlowIn: { value: 0 }, uAlpha: { value: 1 }, uCrease: { value: 1 }, uKey: { value: 0.42 }, uStudio: { value: 0 } };
  const mesh = new THREE.Mesh(geo, new THREE.ShaderMaterial({ uniforms: uni, vertexShader: COMMON + LIGHT + CRANE_V, fragmentShader: COMMON + LIGHT + FOG + OUTPUT + PAPER_F, side: THREE.DoubleSide, defines: { ...defines, FLAT: 1 } })); mesh.frustumCulled = false; mesh.renderOrder = 5; mesh.userData.shadow = depthMat();
  const holder = new THREE.Group(); holder.add(mesh);
  const flatQ = new THREE.Quaternion(), craneQ = new THREE.Quaternion(...C.pose), Q = new THREE.Quaternion(), p = new THREE.Vector3();
  // in the crane's own frame: where the wings hinge, and how far out each point is
  const lastF = (C.frames - 1) * C.verts * 3, side = new Float32Array(C.verts), fwd = new Float32Array(C.verts);
  for (let i = 0; i < C.verts; i++) { p.set(q[lastF + i * 3] * k, q[lastF + i * 3 + 1] * k, q[lastF + i * 3 + 2] * k).applyQuaternion(craneQ); side[i] = p.x; fwd[i] = p.z; }
  /** fold 0 is the flat sheet, 1 the finished crane. flap is an angle in radians at the wing tips. */
  const pose = (fold: number, flap = 0) => {
    const f = clamp(fold), turn = smooth(0.12, 0.92, f); let i = 0; while (i < C.frames - 2 && C.at[i + 1] < f) i++;
    const t = clamp((f - C.at[i]) / (C.at[i + 1] - C.at[i])), a = i * C.verts * 3, b = a + C.verts * 3; Q.slerpQuaternions(flatQ, craneQ, turn); const w = smooth(0.9, 1, f) * flap;
    for (let j = 0; j < C.verts; j++) {
      p.set(q[a + j * 3] + (q[b + j * 3] - q[a + j * 3]) * t, q[a + j * 3 + 1] + (q[b + j * 3 + 1] - q[a + j * 3 + 1]) * t, q[a + j * 3 + 2] + (q[b + j * 3 + 2] - q[a + j * 3 + 2]) * t).multiplyScalar(k).applyQuaternion(Q);
      if (w) { const s = Math.sign(side[j]), out = Math.max(0, Math.abs(side[j]) - 0.13), g = smooth(0.02, 0.3, out), an = w * g * (1 + out * 0.5) * s, dx = p.x - s * 0.13, dy = p.y + 0.02, c = Math.cos(an), sn = Math.sin(an); if (g > 0) { p.x = s * 0.13 + dx * c - dy * sn; p.y = -0.02 + dx * sn + dy * c; } }
      v[j * 3] = p.x; v[j * 3 + 1] = p.y; v[j * 3 + 2] = p.z;
    }
    for (let j = 0; j < tris; j++) { const s = C.tri[j] * 3; pos[j * 3] = v[s]; pos[j * 3 + 1] = v[s + 1]; pos[j * 3 + 2] = v[s + 2]; }
    geo.attributes.position.needsUpdate = true;
  };
  pose(1);
  // the flat sheet is two units square; this is its middle
  const xs = Array.from({ length: C.verts }, (_, i) => q[i * 3] * k), ys = Array.from({ length: C.verts }, (_, i) => q[i * 3 + 1] * k);
  return { group: holder, mesh, pose, uni, center: new THREE.Vector3((Math.min(...xs) + Math.max(...xs)) / 2, (Math.min(...ys) + Math.max(...ys)) / 2, 0) };
};

/** The sheet itself: Devang's résumé, set in type, drawn once and printed on the paper. */
export const inkTexture = (draw: (g: CanvasRenderingContext2D, s: number) => void, size: number) => {
  const c = document.createElement('canvas'); c.width = c.height = size; const g = c.getContext('2d')!; g.fillStyle = '#fff'; g.fillRect(0, 0, size, size); drawCreases(g, size, 1, 'rgba(255,60,255,.85)', size / 540); draw(g, size);
  const t = new THREE.CanvasTexture(c); t.anisotropy = 8; t.generateMipmaps = true; t.minFilter = THREE.LinearMipmapLinearFilter; return t;
};
