import type { Tier } from '@/world/quality';

/** Reads what the browser says about its graphics chip. Empty when it will not say. */
export const gpuName = () => {
  try { const gl = document.createElement('canvas').getContext('webgl2'); if (!gl) return null; const x = gl.getExtension('WEBGL_debug_renderer_info'), n = String(gl.getParameter(x ? x.UNMASKED_RENDERER_WEBGL : gl.RENDERER) ?? ''); gl.getExtension('WEBGL_lose_context')?.loseContext(); return n; } catch { return null; }
};

/** A first guess at how dense a forest this device can draw. The walk then adjusts its resolution to keep 60 frames a second. */
export const pickTier = (): Tier | null => {
  const asked = new URLSearchParams(location.search).get('tier'); if (asked === 'high' || asked === 'mid' || asked === 'low') return asked;
  const name = gpuName(); if (name === null || /swiftshader|llvmpipe|software|basic render/i.test(name)) return null;
  const touch = matchMedia('(pointer: coarse)').matches, small = Math.min(screen.width, screen.height) < 700;
  if (touch || small) return 'low';
  if (/nvidia|geforce|quadro|rtx|radeon rx|radeon pro|apple m\d|apple gpu|arc\b/i.test(name)) return 'high';
  return 'mid';
};

/** A phone in the hand: it gets the half-size textures. Tablets and small laptops draw far more pixels and keep the full ones. */
export const isPhone = (): boolean => matchMedia('(pointer: coarse)').matches && Math.min(screen.width, screen.height) < 600;
