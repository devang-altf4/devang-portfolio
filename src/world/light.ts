import * as THREE from 'three';
import { COMMON, OUTPUT } from './glsl';
import type { Uniforms } from './env';

/** Soft sun shadows, drawn once per stop: forest, letters and screens are still, so one blurred map is enough. */
export const createShadow = (gl: THREE.WebGLRenderer, shared: Uniforms, size: number) => {
  const type = gl.extensions.has('EXT_color_buffer_float') && gl.extensions.has('OES_texture_float_linear') ? THREE.FloatType : THREE.HalfFloatType;
  const mk = (depth: boolean) => new THREE.WebGLRenderTarget(size, size, { type, format: THREE.RGBAFormat, minFilter: THREE.LinearFilter, magFilter: THREE.LinearFilter, depthBuffer: depth, generateMipmaps: false });
  const a = mk(true), b = mk(false), cam = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1), bias = new THREE.Matrix4().set(0.5, 0, 0, 0.5, 0, 0.5, 0, 0.5, 0, 0, 0.5, 0.5, 0, 0, 0, 1);
  const quad = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), new THREE.ShaderMaterial({ uniforms: { t: { value: null }, d: { value: new THREE.Vector2() } }, vertexShader: 'varying vec2 v; void main(){ v = uv; gl_Position = vec4(position.xy, 0., 1.); }', fragmentShader: 'varying vec2 v; uniform sampler2D t; uniform vec2 d; void main(){ vec4 c = texture2D(t, v) * .1964; c += (texture2D(t, v + d * 1.41) + texture2D(t, v - d * 1.41)) * .2969; c += (texture2D(t, v + d * 3.29) + texture2D(t, v - d * 3.29)) * .0945; c += (texture2D(t, v + d * 5.18) + texture2D(t, v - d * 5.18)) * .0104; gl_FragColor = c; }', depthTest: false, depthWrite: false }));
  quad.frustumCulled = false; const qs = new THREE.Scene(); qs.add(quad); const qc = new THREE.Camera(), swap: [THREE.Mesh, THREE.Material | THREE.Material[], boolean][] = [], clear = new THREE.Color();
  shared.uShadowMap.value = a.texture;
  // the work of one map, cut into pieces of similar size so that no single frame has to carry all of it
  type Job = { slices: THREE.Mesh[][]; next: number }; let job: Job | null = null; const PIECES = 6;
  const casters = (scene: THREE.Scene) => { const list: THREE.Mesh[] = []; scene.traverse((o) => { const m = o as THREE.Mesh; if (m.isMesh && m.userData.shadow && m.visible) list.push(m); }); return list; };
  const weight = (m: THREE.Mesh) => { const g = m.geometry as THREE.InstancedBufferGeometry; return (g.index?.count ?? g.attributes.position.count) * (g.isInstancedBufferGeometry ? g.instanceCount : 1) + 600; };
  const draw = (scene: THREE.Scene, only: Set<THREE.Mesh>, first: boolean) => {
    scene.traverse((o) => { const m = o as THREE.Mesh; if (!m.isMesh) return; swap.push([m, m.material, m.visible]); if (only.has(m)) m.material = m.userData.shadow; else m.visible = false; });
    const prev = gl.getRenderTarget(), alpha = gl.getClearAlpha(), auto = gl.autoClear; gl.getClearColor(clear); gl.autoClear = false; gl.setRenderTarget(a); if (first) { gl.setClearColor(0xffffff, 1); gl.clear(); } gl.render(scene, cam);
    swap.forEach(([m, mat, vis]) => { m.material = mat; m.visible = vis; }); swap.length = 0; gl.setRenderTarget(prev); gl.setClearColor(clear, alpha); gl.autoClear = auto;
  };
  const blur = () => { const prev = gl.getRenderTarget(), u = quad.material.uniforms; for (const s of [1, 1.9]) { u.t.value = a.texture; u.d.value.set(s / size, 0); gl.setRenderTarget(b); gl.render(qs, qc); u.t.value = b.texture; u.d.value.set(0, s / size); gl.setRenderTarget(a); gl.render(qs, qc); } gl.setRenderTarget(prev); };
  return {
    /** Aims the sun at a place. Call `step` until it answers true. */
    begin(scene: THREE.Scene, center: THREE.Vector3, sun: THREE.Vector3, radius: number) {
      const far = 150; cam.position.copy(center).addScaledVector(sun, 80); cam.up.set(0, 1, 0); cam.lookAt(center); cam.left = -radius; cam.right = radius; cam.top = radius; cam.bottom = -radius; cam.near = 1; cam.far = far; cam.updateProjectionMatrix(); cam.updateMatrixWorld(true);
      const list = casters(scene), share = list.reduce((s, m) => s + weight(m), 0) / PIECES, slices: THREE.Mesh[][] = [[]]; let sum = 0; for (const m of list) { if (sum > share) { slices.push([]); sum = 0; } slices[slices.length - 1].push(m); sum += weight(m); }
      job = { slices, next: 0 }; (shared.uShadowMat.value as THREE.Matrix4).copy(bias).multiply(cam.projectionMatrix).multiply(cam.matrixWorldInverse);
    },
    step(scene: THREE.Scene) { if (!job) return true; if (job.next < job.slices.length) { draw(scene, new Set(job.slices[job.next]), job.next === 0); job.next++; return false; } blur(); job = null; return true; },
    dispose() { a.dispose(); b.dispose(); },
  };
};

/** The camera's side: sunbeams through the mist, glow, and a gentle finish. */
const FS = 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = vec4(position.xy, 0., 1.); }';
export const createPost = (gl: THREE.WebGLRenderer, shared: Uniforms, o: { samples: number; beams: number }) => {
  const HF = { type: THREE.HalfFloatType, format: THREE.RGBAFormat, minFilter: THREE.LinearFilter, magFilter: THREE.LinearFilter, depthBuffer: false } as const;
  const main = new THREE.WebGLRenderTarget(4, 4, { ...HF, depthBuffer: true, samples: o.samples }); main.depthTexture = new THREE.DepthTexture(4, 4, THREE.UnsignedIntType);
  const mips = Array.from({ length: 5 }, () => new THREE.WebGLRenderTarget(4, 4, HF)), ups = Array.from({ length: 4 }, () => new THREE.WebGLRenderTarget(4, 4, HF)), ray = [0, 1].map(() => new THREE.WebGLRenderTarget(4, 4, HF));
  const pass = (fs: string, u: Uniforms, d: Record<string, number> = {}) => new THREE.ShaderMaterial({ uniforms: u, vertexShader: FS, fragmentShader: fs, depthTest: false, depthWrite: false, defines: d });
  const t = () => ({ value: null as THREE.Texture | null }), v2 = () => ({ value: new THREE.Vector2() });
  const down = pass('varying vec2 vUv; uniform sampler2D t; uniform vec2 d; uniform float first; vec3 s(vec2 o){ vec3 c = texture2D(t, vUv + o * d).rgb; if (first > .5) { c = min(c, vec3(6.)); float l = max(c.r, max(c.g, c.b)); c *= smoothstep(.85, 1.9, l); } return c; } void main(){ vec3 c = s(vec2(0.)) * .25; c += (s(vec2(-1.)) + s(vec2(1.)) + s(vec2(1., -1.)) + s(vec2(-1., 1.))) * .1375; c += (s(vec2(2., 0.)) + s(vec2(-2., 0.)) + s(vec2(0., 2.)) + s(vec2(0., -2.))) * .05; gl_FragColor = vec4(c, 1.); }', { t: t(), d: v2(), first: { value: 0 } });
  const up = pass('varying vec2 vUv; uniform sampler2D t, h; uniform vec2 d; uniform float k; void main(){ vec3 c = texture2D(t, vUv).rgb * .25; c += (texture2D(t, vUv + vec2(d.x, 0.)).rgb + texture2D(t, vUv - vec2(d.x, 0.)).rgb + texture2D(t, vUv + vec2(0., d.y)).rgb + texture2D(t, vUv - vec2(0., d.y)).rgb) * .125; c += (texture2D(t, vUv + d).rgb + texture2D(t, vUv - d).rgb + texture2D(t, vUv + vec2(d.x, -d.y)).rgb + texture2D(t, vUv + vec2(-d.x, d.y)).rgb) * .0625; gl_FragColor = vec4(c * k + texture2D(h, vUv).rgb, 1.); }', { t: t(), h: t(), d: v2(), k: { value: 1 } });
  const inv = { value: new THREE.Matrix4() }, eye = { value: new THREE.Vector3() }, depth = { value: main.depthTexture as THREE.Texture };
  const beams = pass(COMMON + /* glsl */ `
varying vec2 vUv; uniform sampler2D tDepth; uniform mat4 uInv; uniform vec3 uEye2;
void main(){
  float z = texture2D(tDepth, vUv).x; vec4 w = uInv * vec4(vUv * 2. - 1., z * 2. - 1., 1.); vec3 p = w.xyz / w.w, r = p - uEye2; float L = min(length(r), 58.); r = normalize(r);
  float j = fract(52.9829189 * fract(dot(gl_FragCoord.xy, vec2(.06711056, .00583715)))), acc = 0., st = L / float(STEPS);
  for (int i = 0; i < STEPS; i++) { vec3 q = uEye2 + r * st * (float(i) + j); vec3 s = (uShadowMat * vec4(q, 1.)).xyz; vec2 e = min(s.xy, 1. - s.xy); float in1 = step(0., min(e.x, e.y)); vec2 m = texture2D(uShadowMap, s.xy).xy; float d = s.z - m.x, v = max(m.y - m.x * m.x, .00003); float lit = d <= 0. ? 1. : smoothstep(.3, 1., v / (v + d * d)); acc += mix(.35, lit, in1) * exp(-max(q.y, 0.) * .11); }
  float ph = pow(max(dot(r, uSunDir), 0.), 3.) * .9 + .1; acc = max(acc / float(STEPS) - .22, 0.) * 1.25 * (1. - exp(-L * .03)) * ph; gl_FragColor = vec4(vec3(acc), 1.);
}`, { ...shared, tDepth: depth, uInv: inv, uEye2: eye }, { STEPS: Math.max(1, o.beams) });
  const soft = pass('varying vec2 vUv; uniform sampler2D t; uniform vec2 d; void main(){ float c = 0., w = 0.; for (int i = -4; i <= 4; i++) { float k = exp(-float(i * i) * .12); c += texture2D(t, vUv + d * float(i)).r * k; w += k; } gl_FragColor = vec4(vec3(c / w), 1.); }', { t: t(), d: v2() });
  const uClear = { value: 1 }; // 0 while the mist covers everything: then there are no sunbeams and no darker corners
  const final = pass(COMMON + OUTPUT + /* glsl */ `
varying vec2 vUv; uniform sampler2D tMain, tBloom, tRay; uniform float uBloom, uNight, uClear, uAspect;
void main(){
  vec3 c = texture2D(tMain, vUv).rgb; float ray = texture2D(tRay, vUv).r;
  c += uFogSun * uSunCol * ray * RAYK * uShadowAmt * uClear; c += texture2D(tBloom, vUv).rgb * uBloom * .24;
  vec2 q = (vUv - .5) * vec2(mix(1., uAspect, .35), 1.); c *= 1. - smoothstep(.32, .95, length(q)) * .34 * uClear;
  c = grade(c);
  c = toSRGB(c); c += (hash2(gl_FragCoord.xy + fract(uTime) * 61.) - .5) * .014; gl_FragColor = vec4(c, 1.);
}`, { ...shared, tMain: { value: main.texture }, tBloom: { value: ups[0].texture }, tRay: { value: ray[0].texture }, uClear, uAspect: { value: 1 } }, { RAYK: 0 });
  final.defines.RAYK = o.beams ? '.3' : '0.';
  const quad = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), final), qs = new THREE.Scene(), qc = new THREE.Camera(); quad.frustumCulled = false; qs.add(quad);
  const run = (m: THREE.ShaderMaterial, to: THREE.WebGLRenderTarget | null) => { quad.material = m; gl.setRenderTarget(to); gl.render(qs, qc); };
  return {
    uClear, target: main,
    resize(w: number, h: number) { main.setSize(w, h); let a = w, b = h; mips.forEach((m, i) => { a = Math.max(2, a >> 1); b = Math.max(2, b >> 1); m.setSize(a, b); if (i < 4) ups[i].setSize(a, b); }); ray.forEach((r) => r.setSize(Math.max(2, w >> 2), Math.max(2, h >> 2))); final.uniforms.uAspect.value = w / h; },
    render(scene: THREE.Scene, cam: THREE.PerspectiveCamera) {
      gl.setRenderTarget(main); gl.clear(); gl.render(scene, cam);
      if (o.beams) { inv.value.multiplyMatrices(cam.projectionMatrix, cam.matrixWorldInverse).invert(); eye.value.copy(cam.position); run(beams, ray[0]); soft.uniforms.t.value = ray[0].texture; soft.uniforms.d.value.set(1 / ray[0].width, 0); run(soft, ray[1]); soft.uniforms.t.value = ray[1].texture; soft.uniforms.d.value.set(0, 1 / ray[0].height); run(soft, ray[0]); }
      let src: THREE.WebGLRenderTarget = main; mips.forEach((m, i) => { down.uniforms.t.value = src.texture; down.uniforms.d.value.set(1 / src.width, 1 / src.height); down.uniforms.first.value = i ? 0 : 1; run(down, m); src = m; });
      let low = mips[4]; for (let i = 3; i >= 0; i--) { up.uniforms.t.value = low.texture; up.uniforms.h.value = mips[i].texture; up.uniforms.d.value.set(1 / low.width, 1 / low.height); run(up, ups[i]); low = ups[i]; }
      run(final, null);
    },
    dispose() { [main, ...mips, ...ups, ...ray].forEach((r) => r.dispose()); },
  };
};
