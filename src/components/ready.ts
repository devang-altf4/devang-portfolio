/**
 * Minimal handshake between ChromeStage3D (frame preloader), Loader, and Hero.
 */
let release: () => void = () => {};

export const pageReady = new Promise<void>((resolve) => {
  release = resolve;
});

export function markPageReady() {
  release();
}

let stageProgress = 0;
const listeners = new Set<(p: number) => void>();

export function reportStageProgress(p: number) {
  const clamped = Math.min(1, Math.max(stageProgress, p));
  stageProgress = clamped;
  listeners.forEach((fn) => fn(clamped));
}

export function subscribeStageProgress(fn: (p: number) => void) {
  listeners.add(fn);
  fn(stageProgress);
  return () => {
    listeners.delete(fn);
  };
}
