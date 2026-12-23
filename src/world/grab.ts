const QUIET = 5000, TRIES = 3, wait = (ms: number) => new Promise((r) => setTimeout(r, ms));
/** When any download last received something. One clock for all, so a file that waits its turn on a slow line is not taken for a dead one. */
let heard = 0;

/** Downloads a picture. When the line goes quiet or the server says no, it asks again before giving up. */
export const grab = async (url: string): Promise<Blob> => {
  for (let i = 1; ; i++) {
    heard = performance.now(); const stop = new AbortController(), watch = setInterval(() => { if (performance.now() - heard > QUIET) stop.abort(); }, 500);
    try {
      const r = await fetch(url, { signal: stop.signal }); if (!r.ok || !r.body) throw new Error(`${r.status} for ${url}`);
      const read = r.body.getReader(), parts: BlobPart[] = [];
      for (;;) { const { done, value } = await read.read(); heard = performance.now(); if (done) break; parts.push(value as unknown as BlobPart); }
      return new Blob(parts, { type: r.headers.get('content-type') ?? 'image/webp' });
    } catch (e) { if (i >= TRIES) throw e; } finally { clearInterval(watch); }
    await wait(500 * i);
  }
};
