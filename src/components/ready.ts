let ready = false;
let release: () => void = () => {};

export const pageReady = new Promise<void>((resolve) => {
  release = resolve;
});

export function isPageReady() {
  return ready;
}

export function markPageReady() {
  ready = true;
  release();
}
