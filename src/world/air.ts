import * as THREE from 'three';
import { COMMON, FOG, LIGHT, OUTPUT } from './glsl';
import type { Uniforms } from './env';
import { rng } from './rng';

/** Sky, clouds, far mountains, and the petals drifting through the air. */
const SKY_V = /* glsl */ `varying vec3 vD; void main(){ vD = position; vec4 p = projectionMatrix * mat4(mat3(viewMatrix)) * vec4(position, 1.); gl_Position = p.xyww; }`;
const SKY_F = /* glsl */ `
uniform vec3 uZen, uMid, uHor, uGlow; uniform float uGlowK, uStars, uNight; varying vec3 vD;
void main(){
  vec3 d = normalize(vD); float y = d.y; vec3 c = mix(uHor, uMid, smoothstep(-.02, .2, y)); c = mix(c, uZen, smoothstep(.12, .72, y));
  float s = max(dot(d, uSunDir), 0.);
  c += uGlow * uGlowK * (pow(s, 7.) * .3 + pow(s, 48.) * .32 + pow(s, 420.) * .9 + smoothstep(.99952, .99968, s) * 5. * (1. - uNight));
  c = mix(uFogCol, c, smoothstep(-.09, .1, y));
  if (uStars > .01) { vec2 q = d.xz / (abs(d.y) + .35) * 46.; vec2 i = floor(q), f = fract(q) - .5; float h = hash2(i); vec2 o = vec2(hash2(i + 7.), hash2(i + 13.)) - .5;
    float tw = .65 + .35 * sin(uTime * (1. + h * 3.) + h * 40.); c += vec3(.85, .9, 1.) * smoothstep(.075 * h, .0, length(f - o * .7)) * step(.62, h) * tw * uStars * smoothstep(.04, .4, y) * 1.3; }
  gl_FragColor = finish(c, 1.);
}`;
const CARD_V = /* glsl */ `varying vec2 vUv; varying vec3 vD; void main(){ vUv = uv; vec3 w = mat3(modelMatrix) * position + modelMatrix[3].xyz; vD = w; vec4 p = projectionMatrix * mat4(mat3(viewMatrix)) * vec4(w, 1.); gl_Position = vec4(p.xy, p.w * .99998, p.w); }`;
const CLOUD_F = /* glsl */ `
uniform sampler2D uMap; uniform vec3 uCloudLit, uCloudShade, uGlow; uniform float uCloudA, uGlowK, uFade; varying vec2 vUv; varying vec3 vD;
void main(){
  vec4 t = texture2D(uMap, vUv); float l = dot(t.rgb, vec3(.33)); vec3 d = normalize(vD); float s = max(dot(d, uSunDir), 0.);
  vec3 c = mix(uCloudShade, uCloudLit, smoothstep(.3, .9, l)); c += uGlow * uGlowK * pow(s, 10.) * .5 * (1. - t.a * .4);
  c = mix(c, uFogCol, smoothstep(.16, -.02, d.y) * .75);
  gl_FragColor = finish(c, t.a * uCloudA * uFade);
}`;
const MOUNT_F = /* glsl */ `
uniform sampler2D uMap; uniform vec3 uFarCol, uFolBody; uniform float uNight, uFade; varying vec2 vUv; varying vec3 vD;
void main(){
  vec4 t = texture2D(uMap, vUv); vec3 d = normalize(vD); float l = dot(t.rgb, vec3(.33)), s = pow(max(dot(d, uSunDir), 0.), 6.);
  vec3 c = mix(t.rgb, uFarCol * mix(.55, 1.5, l), .72) * (uSunCol * .26 + uSkyAmb * .75); float low = smoothstep(.62, .06, vUv.y);
  c = mix(c, mix(uFogCol, uFogSun, s * .8), clamp(low * .95 + .18 + s * .35, 0., 1.));
  gl_FragColor = finish(c, t.a * uFade * smoothstep(0., .1, vUv.x) * smoothstep(1., .9, vUv.x));
}`;

const PETAL_V = /* glsl */ `
attribute vec2 aCorner; attribute vec4 aS, aT; uniform vec3 uBox, uEyeV, uPointerV; uniform vec4 uPointer; uniform float uFall, uKeep; varying vec2 vUv; varying vec3 vW, vN; varying float vA;
mat3 rot(vec3 a, float t){ float c = cos(t), s = sin(t), o = 1. - c; return mat3(o*a.x*a.x+c, o*a.x*a.y-a.z*s, o*a.z*a.x+a.y*s, o*a.x*a.y+a.z*s, o*a.y*a.y+c, o*a.y*a.z-a.x*s, o*a.z*a.x-a.y*s, o*a.y*a.z+a.x*s, o*a.z*a.z+c); }
void main(){
  float t = uTime, sp = .55 + .6 * aS.w;
  vec3 p = aS.xyz * uBox; p.y -= t * sp * .62 * uFall; p.xz += vec2(.62, .34) * t * (.55 + aT.x * .7);
  p += vec3(sin(t * (.7 + aT.y) + aT.z * 6.3) * .55, sin(t * .9 + aT.x * 6.3) * .12, cos(t * (.6 + aT.x) + aT.w * 6.3) * .55);
  p = mod(p - cameraPosition - uEyeV + uBox * .5, uBox) - uBox * .5 + cameraPosition + uEyeV;
  // the pointer moves the air: petals near its ray swirl away with it
  vec3 rel = p - cameraPosition; vec3 ray = uPointer.xyz; float along = max(dot(rel, ray), 0.); vec3 off = rel - ray * along; float r = length(off);
  float f = exp(-r * r / (.35 + along * .1)) * uPointer.w; p += (uPointerV * 1.5 + normalize(off + .001) * .55 + cross(ray, off) * 1.4) * f;
  vec3 ax = normalize(aT.xyz - .5 + vec3(.01)); mat3 M = rot(ax, t * (1.1 + aT.w * 2.6) + aS.w * 20.);
  vec3 q = vec3(aCorner, (aCorner.x * aCorner.x - .4) * .35) * (.032 + .026 * aT.w); vec3 wp = p + M * q;
  float d = length(rel); vA = smoothstep(.35, 1.3, d) * smoothstep(uBox.x * .5, uBox.x * .36, d) * step(aT.y, uKeep);
  if (vA <= 0.) { gl_Position = vec4(2., 2., 2., 1.); return; }
  float cell = floor(aT.z * 15.99); vUv = (aCorner * .46 + .5 + vec2(mod(cell, 4.), floor(cell / 4.))) * .25; vW = wp; vN = M * vec3(0., 0., 1.);
  gl_Position = projectionMatrix * viewMatrix * vec4(wp, 1.);
}`;
const PETAL_F = /* glsl */ `
uniform sampler2D uMap; uniform vec3 uFolThru; varying vec2 vUv; varying vec3 vW, vN; varying float vA;
void main(){
  vec4 t = texture2D(uMap, vUv); float a = clamp((t.a - .45) / max(fwidth(t.a), .0001) + .5, 0., 1.) * vA; if (a < .05) discard;
  vec3 v = normalize(cameraPosition - vW), n = normalize(vN); n *= sign(dot(n, v)); float ndl = max(dot(n, uSunDir), 0.), thru = max(-dot(n, uSunDir), 0.), back = pow(max(dot(-v, uSunDir), 0.), 2.);
  vec3 c = t.rgb * (uSunCol * (ndl * .7 + .16) + uSkyAmb * .9 + lamps(vW, n, .8)) + t.rgb * uFolThru * uSunCol * (thru * .35 + back * .3);
  gl_FragColor = finish(applyFog(c, vW), a);
}`;

export const createAir = (shared: Uniforms, tex: Record<'cloud1' | 'cloud2' | 'mountains' | 'petals' | 'moon', THREE.Texture>, q: { petals: number; defines: Record<string, string | number> }) => {
  const group = new THREE.Group(), r = rng(77);
  const sky = new THREE.Mesh(new THREE.SphereGeometry(100, 40, 24), new THREE.ShaderMaterial({ uniforms: shared, vertexShader: SKY_V, fragmentShader: COMMON + FOG + OUTPUT + SKY_F, side: THREE.BackSide, depthWrite: false, defines: q.defines }));
  sky.frustumCulled = false; sky.renderOrder = 8; group.add(sky);
  const fade = { value: 1 };
  const card = (map: THREE.Texture, az: number, el: number, wDeg: number, aspect: number, fs: string, order: number, flip = false) => {
    const w = 2 * 100 * Math.tan(THREE.MathUtils.degToRad(wDeg / 2)), m = new THREE.Mesh(new THREE.PlaneGeometry(w * (flip ? -1 : 1), w / aspect), new THREE.ShaderMaterial({ uniforms: { ...shared, uMap: { value: map }, uFade: fade }, vertexShader: CARD_V, fragmentShader: COMMON + FOG + OUTPUT + fs, transparent: true, depthWrite: false, side: THREE.DoubleSide, defines: q.defines }));
    const a = THREE.MathUtils.degToRad(az), e = THREE.MathUtils.degToRad(el); m.position.set(Math.sin(a) * Math.cos(e) * 100, Math.sin(e) * 100, -Math.cos(a) * Math.cos(e) * 100); m.lookAt(0, 0, 0); m.renderOrder = order; m.frustumCulled = false; group.add(m); return m;
  };
  const clouds = [card(tex.cloud1, -34, 15, 40, 1.525, CLOUD_F, 9), card(tex.cloud2, 22, 12.5, 58, 3.3, CLOUD_F, 9), card(tex.cloud1, 66, 16, 44, 1.525, CLOUD_F, 9, true), card(tex.cloud2, -88, 13, 62, 3.3, CLOUD_F, 9, true), card(tex.cloud1, 150, 16, 50, 1.525, CLOUD_F, 9), card(tex.cloud2, -150, 13, 60, 3.3, CLOUD_F, 9)];
  [0, 66, 132, 198, 264, 330].forEach((az, i) => card(tex.mountains, az - 8, 5.2, 74, 3.88, MOUNT_F, 10, i % 2 === 1));
  const moon = card(tex.moon, 15, 19, 5.2, 1, /* glsl */ `uniform sampler2D uMap; uniform float uNight, uFade; varying vec2 vUv; varying vec3 vD; void main(){ vec4 t = texture2D(uMap, vUv); float a = smoothstep(.75, 1., uNight); gl_FragColor = finish(t.rgb * vec3(1.05, 1.02, .95) * 1.55, t.a * a); }`, 9.5);
  const g = new THREE.InstancedBufferGeometry(), S = new Float32Array(q.petals * 4), T = new Float32Array(q.petals * 4);
  g.setAttribute('position', new THREE.Float32BufferAttribute(new Float32Array(12), 3)); g.setAttribute('aCorner', new THREE.Float32BufferAttribute([-1, -1, 1, -1, 1, 1, -1, 1], 2)); g.setIndex([0, 1, 2, 0, 2, 3]);
  for (let i = 0; i < q.petals; i++) { S.set([r(), r(), r(), r()], i * 4); T.set([r(), r(), r(), r()], i * 4); }
  g.setAttribute('aS', new THREE.InstancedBufferAttribute(S, 4)); g.setAttribute('aT', new THREE.InstancedBufferAttribute(T, 4)); g.instanceCount = q.petals;
  const uEyeV = { value: new THREE.Vector3() }, uFall = { value: 1 }, uKeep = { value: 1 };
  const petals = new THREE.Mesh(g, new THREE.ShaderMaterial({ uniforms: { ...shared, uMap: { value: tex.petals }, uBox: { value: new THREE.Vector3(24, 13, 24) }, uEyeV, uFall, uKeep }, vertexShader: COMMON + PETAL_V, fragmentShader: COMMON + LIGHT + FOG + OUTPUT + PETAL_F, transparent: true, depthWrite: false, side: THREE.DoubleSide, defines: q.defines }));
  petals.frustumCulled = false; petals.renderOrder = 20; group.add(petals);
  const f = new THREE.Vector3();
  return { group, petals, clouds, moon, uKeep, update(cam: THREE.PerspectiveCamera, dt: number) { cam.getWorldDirection(f); uEyeV.value.copy(f).multiplyScalar(8); clouds.forEach((c, i) => { c.position.applyAxisAngle(c.up, dt * 0.0006 * (1 + (i % 3) * 0.4)); c.lookAt(0, 0, 0); }); } };
};
