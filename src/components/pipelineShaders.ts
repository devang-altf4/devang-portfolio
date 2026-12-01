export const planeVertex = `
  varying vec2 vUv;
  void main() {
    vUv = uv;
    gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
  }
`;

export const stripFragment = `
  uniform vec3 tint;
  uniform float strength;
  varying vec2 vUv;
  void main() {
    float crossSection = exp(-abs(vUv.x - .5) * 12.);
    float tail = pow(vUv.y, 2.2);
    gl_FragColor = vec4(tint, strength * crossSection * tail);
    #include <colorspace_fragment>
  }
`;

export const holoFragment = `
  uniform sampler2D capture;
  uniform vec3 tint;
  uniform float strength;
  uniform float phase;
  uniform float time;
  uniform float screenAspect;
  uniform float imageAspect;
  varying vec2 vUv;

  float noise(float n) {
    return fract(sin(n * 47.17) * 8192.7);
  }

  void main() {
    float row = floor(vUv.y * 27.);
    float interference = step(.77, noise(row + floor(time * 23.)));
    float shift = interference * (noise(row + 3.) - .5) * (1. - phase) * .30;
    vec2 uv = vUv;
    uv.x += shift;
    vec2 imageUV = (uv - .5) * max(vec2(screenAspect / imageAspect, imageAspect / screenAspect), vec2(1.)) + .5;
    float inFrame = step(0., imageUV.x) * step(imageUV.x, 1.) * step(0., imageUV.y) * step(imageUV.y, 1.);
    vec3 image = texture2D(capture, clamp(imageUV, 0., 1.)).rgb;
    float bands = vUv.y * 715.;
    float scanline = .92 + .08 * sin(bands) * (1. - smoothstep(.7, 2.7, fwidth(bands)));
    float scan = exp(-abs(vUv.y - fract(time * .31)) * 85.);
    float reveal = smoothstep(phase - .16, phase + .015, vUv.y);
    float edge = min(min(vUv.x, 1. - vUv.x), min(vUv.y, 1. - vUv.y));
    vec3 color = mix(tint * .06, image * scanline, inFrame * .86) + tint * (.075 + scan * .18);
    color = mix(color, tint, interference * (1. - phase) * .55);
    color += tint * (.65 * (1. - smoothstep(.002, .014, edge)));
    gl_FragColor = vec4(color, strength * mix(1. - reveal * .91, 1., step(.96, phase)));
    #include <colorspace_fragment>
  }
`;

export const sparkVertex = `
  attribute float strength;
  varying float energy;
  uniform float density;
  void main() {
    energy = strength;
    vec4 point = modelViewMatrix * vec4(position, 1.);
    gl_Position = projectionMatrix * point;
    gl_PointSize = density * clamp(35. / -point.z, 1.5, 9.) * (.56 + energy * .75);
  }
`;

export const sparkFragment = `
  varying float energy;
  uniform vec3 tint;
  void main() {
    float core = max(0., 1. - length(gl_PointCoord - .5) * 2.);
    gl_FragColor = vec4(mix(tint, vec3(1.), core * .72), core * energy);
    #include <colorspace_fragment>
  }
`;
