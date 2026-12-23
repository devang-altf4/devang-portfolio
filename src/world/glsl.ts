// Shared shader code: one sun, one fog, one set of lamps for everything in the forest.
export const LAMPS = 8;

export const COMMON = /* glsl */ `
precision highp float;
#define LAMPS ${LAMPS}
uniform float uTime, uShadowAmt, uGust;
uniform vec3 uSunDir, uSunCol, uSkyAmb, uGndAmb, uFogCol, uFogSun;
uniform vec4 uFogP; // x distance density, y ground-mist density, z mist falloff, w mist floor
uniform mat4 uShadowMat;
uniform sampler2D uShadowMap;
uniform vec4 uLampP[LAMPS]; // xyz, reach
uniform vec3 uLampC[LAMPS];

float hash1(float n){ return fract(sin(n) * 43758.5453); }
float hash2(vec2 p){ p = fract(p * vec2(123.34, 456.21)); p += dot(p, p + 45.32); return fract(p.x * p.y); }
float vnoise(vec2 p){
  vec2 i = floor(p), f = fract(p); f = f * f * (3. - 2. * f);
  return mix(mix(hash2(i), hash2(i + vec2(1, 0)), f.x), mix(hash2(i + vec2(0, 1)), hash2(i + vec2(1, 1)), f.x), f.y);
}
// slow travelling gusts, shared by grass, blossoms and petals
float windAt(vec2 xz){
  vec2 q = xz * .055 - vec2(.32, .18) * uTime;
  return vnoise(q) * .75 + vnoise(q * 2.7 + 4.) * .25;
}
`;

export const LIGHT = /* glsl */ `
float sunShadow(vec3 wp){
  vec3 p = (uShadowMat * vec4(wp, 1.)).xyz;
  vec2 e = min(p.xy, 1. - p.xy);
  float inside = smoothstep(0., .06, min(e.x, e.y));
  vec2 m = texture2D(uShadowMap, clamp(p.xy, .002, .998)).xy;
  float d = p.z - m.x - .0015;
  float v = max(m.y - m.x * m.x, .00002);
  float s = d <= 0. ? 1. : v / (v + d * d);
  s = smoothstep(.22, 1., s);
  return mix(1., mix(.62, s, inside), uShadowAmt);
}
vec3 lamps(vec3 wp, vec3 n, float wrap){
  vec3 c = vec3(0.);
  for (int i = 0; i < LAMPS; i++) {
    vec3 d = uLampP[i].xyz - wp; float r = uLampP[i].w; if (r <= 0.) continue;
    float l2 = dot(d, d), a = max(0., 1. - l2 / (r * r)); if (a <= 0.) continue;
    float ndl = max(0., (dot(n, d) / sqrt(l2 + .001) + wrap) / (1. + wrap));
    c += uLampC[i] * (a * a * ndl / (.35 + l2 * .22));
  }
  return c;
}
`;

export const FOG = /* glsl */ `
// colour of the mist towards a point, and how much of it lies in between
vec4 fogAt(vec3 wp){
  vec3 ray = wp - cameraPosition; float d = length(ray); vec3 rd = ray / max(d, .001);
  float far = 1. - exp(-pow(d * uFogP.x, 1.35));
  float k = rd.y * uFogP.z; float od = uFogP.y * exp(-max(cameraPosition.y - uFogP.w, -2.) * uFogP.z);
  float mist = 1. - exp(-od * (abs(k) < .0005 ? d : (1. - exp(-clamp(k * d, -12., 60.))) / k));
  float f = 1. - (1. - far) * (1. - mist * .85);
  float s = pow(max(dot(rd, uSunDir), 0.), 5.);
  return vec4(mix(uFogCol, uFogSun, s * .8), clamp(f, 0., 1.));
}
vec3 applyFog(vec3 c, vec3 wp){ vec4 f = fogAt(wp); return mix(c, f.rgb, f.a); }
`;

export const OUTPUT = /* glsl */ `
// Highlights roll off gently so pinks stay pink instead of clipping to white.
vec3 shoulder(vec3 c){ vec3 h = .62 + .38 * (1. - exp(-(c - .62) / .38)); return mix(c, h, step(.62, c)); }
vec3 toSRGB(vec3 c){ c = clamp(c, 0., 1.); return mix(c * 12.92, 1.055 * pow(c, vec3(1. / 2.4)) - .055, step(.0031308, c)); }
vec3 grade(vec3 c){
  c = shoulder(max(c, 0.)); float l = dot(c, vec3(.2126, .7152, .0722));
  return max(mix(vec3(l), c, 1.08), 0.);
}
vec4 finish(vec3 c, float a){
#ifdef DIRECT
  return vec4(toSRGB(grade(c)), a);
#else
  return vec4(c, a);
#endif
}
`;
