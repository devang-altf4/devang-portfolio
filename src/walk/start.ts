import Lenis from 'lenis';
import { createWorld } from '@/world';
import { TIERS } from '@/world/quality';
import { PICTURES } from '@/content/pictures';
import { calling, REST, sites } from '@/content/walk';
import { drawResume, sheetFonts } from '@/content/resume-sheet';
import { RESTS } from '@/world/story';
import { isPhone, pickTier } from './device';

type Options = { canvas: HTMLCanvasElement; mist: HTMLElement; progress: (p: number) => void; drawn: Promise<void>; leave: () => void; /** True once the visitor has been given the ordinary page after all. */ gone: () => boolean };
const clamp = (x: number, a = 0, b = 1) => Math.min(b, Math.max(a, x));
const all = <T extends HTMLElement>(q: string, from: ParentNode = document) => [...from.querySelectorAll<T>(q)];

/**
 * Joins the page to the forest. Scrolling is the ordinary scrolling of an ordinary page; its position becomes one
 * number, the story position S, and everything else (camera, light, which sheet is open) follows from S.
 */
export const startWalk = async ({ canvas, mist, progress, drawn, leave, gone }: Options): Promise<() => void> => {
  const tier = pickTier(); if (!tier) throw new Error('No graphics chip');
  const root = document.documentElement, q = TIERS[tier], coarse = matchMedia('(pointer: coarse)').matches, off: (() => void)[] = [];
  const listen = <K extends keyof WindowEventMap>(t: EventTarget, k: K | string, f: (e: never) => void, o?: AddEventListenerOptions) => { t.addEventListener(k, f as EventListener, o); off.push(() => t.removeEventListener(k, f as EventListener, o)); };

  const world = await createWorld(canvas, { tier, small: isPhone(), pictures: PICTURES, ink: (g, s) => drawResume(g, s, sheetFonts()), onProgress: (p) => progress(p * 0.7) });
  if (gone()) { world.dispose(); return () => {}; }

  // ---- size and sharpness
  let cw = 0, ch = 0, sharp = 1; const best = () => Math.min(devicePixelRatio || 1, q.dpr) * sharp;
  const model = document.querySelector<HTMLElement>('#starz .sheet');
  const fit = () => { cw = canvas.clientWidth; ch = canvas.clientHeight; const high = cw / ch < 0.95; world.resize(cw, ch, best(), !model ? undefined : high ? model.offsetTop / ch : (model.offsetLeft + model.offsetWidth) / cw); };

  // ---- scroll to story and back
  let chapters: { i: number; top: number; h: number }[] = [];
  const measure = () => { const y = scrollY, list = all('[data-ch]'); chapters = list.map((e, k) => { const r = e.getBoundingClientRect(); return { i: Number(e.dataset.ch), top: r.top + y, h: k === list.length - 1 ? Math.max(1, r.height - innerHeight) : r.height }; }); };
  const storyAt = (y: number) => { let c = chapters[0]; for (const x of chapters) if (y >= x.top - 0.5) c = x; return c.i + clamp((y - c.top) / c.h, 0, c === chapters[chapters.length - 1] ? 1 : 0.99999); };
  const scrollAt = (s: number) => { const c = chapters[Math.min(chapters.length - 1, Math.floor(s))]; return c.top + (s - c.i) * c.h; };
  fit(); measure();

  // ---- the words
  type Part = { e: HTMLElement; at: number };
  const parts = all('[data-on]').map((e) => ({ e, on: 0, off: 0, open: false, turn: -2, turns: all('[data-at]', e).map((t): Part => ({ e: t, at: 0 })) }));
  /** `data-off-tall` and friends move a moment for tall screens, where words and picture share less room. */
  const mark = (e: HTMLElement, k: 'on' | 'off' | 'at', none = 99) => Number((world.tall ? e.dataset[`${k}Tall`] : undefined) ?? e.dataset[k] ?? none);
  const place = () => parts.forEach((p) => { p.on = mark(p.e, 'on'); p.off = mark(p.e, 'off'); p.turns.forEach((t) => { t.at = mark(t.e, 'at'); }); }); place();
  const nav = all<HTMLAnchorElement>('[data-part]').map((e) => ({ e, range: e.dataset.part!.split(' ').map(Number) })), arrows = all<HTMLButtonElement>('[data-step]');
  let quiet = true;
  const words = (s: number) => {
    for (const p of parts) {
      const open = !quiet && s >= p.on && s < p.off; if (open !== p.open) { p.open = open; p.e.classList.toggle('on', open); }
      if (!p.turns.length || (!open && s < p.off && s > p.on)) continue;
      let k = 0; p.turns.forEach((t, i) => { if (s >= t.at) k = i; }); if (p.turns[0].at > s && p.e.classList.contains('scroll')) k = -1;
      if (k !== p.turn) { p.turn = k; p.turns.forEach((t, i) => { t.e.classList.toggle('on', i === k); t.e.classList.toggle('now', i === k); t.e.classList.toggle('lit', i <= k); }); if (p.e.classList.contains('placard')) arrows.forEach((b) => { b.disabled = b.dataset.step === '-1' ? k === 0 : k === p.turns.length - 1; }); }
    }
    nav.forEach(({ e, range: [a, b] }) => { if (s >= a && s < b) e.setAttribute('aria-current', 'true'); else e.removeAttribute('aria-current'); });
  };

  // ---- moving
  const lenis = coarse ? null : new Lenis({ lerp: 0.11, smoothWheel: true, syncTouch: false });
  let s = storyAt(scrollY), veil = 0, veilTo = 0, onVeil: (() => void) | null = null;
  const jumpTo = (y: number) => { if (lenis) lenis.scrollTo(y, { immediate: true, force: true }); else scrollTo({ top: y, behavior: 'instant' }); };
  // a glide is a scroll the page makes by itself; any touch of the wheel, the screen or the keys ends it
  let glide: { from: number; to: number; t: number; d: number; m: number } | null = null, still = 0, held = false, way = 1, seenY = scrollY, speed = 0, wheeled = -9;
  /** `v` is how fast the page is already moving, in pixels per second, so a glide can carry on from there instead of starting again from rest. */
  const glideTo = (y: number, d: number, v = 0) => { const span = y - scrollY; glide = { from: scrollY, to: y, t: 0, d, m: Math.abs(span) > 1 ? clamp((v * d) / span, 0, 2.6) : 0 }; };
  const runGlide = (dt: number) => { if (!glide) return; glide.t = Math.min(1, glide.t + dt / glide.d); const k = glide.t; jumpTo(glide.from + (glide.to - glide.from) * (glide.m * k * (1 - k) * (1 - k) + k * k * (3 - 2 * k))); if (k >= 1) glide = null; };
  const drop = () => { glide = null; still = 0; };
  // the last, tiny events of a trackpad's own momentum are not a hand
  listen(window, 'wheel', (e: WheelEvent) => { if (Math.abs(e.deltaY) * (e.deltaMode ? 30 : 1) < 5) return; wheeled = performance.now() / 1000; drop(); }, { passive: true }); listen(window, 'keydown', drop); listen(window, 'touchstart', () => { held = true; drop(); }, { passive: true }); listen(window, 'pointerdown', (e: PointerEvent) => { if (e.pointerType === 'mouse') { held = true; if (!(e.target as Element).closest?.('a, button')) drop(); } }); ['touchend', 'touchcancel', 'pointerup'].forEach((k) => listen(window, k, () => { held = false; still = 0; }, { passive: true }));
  /**
   * Between two composed pictures nobody wants to stand still, so the walk goes on to the next one by itself: one scroll, one picture.
   * After a wheel it takes over while the page is still rolling; fingers, keys and the scrollbar are left to finish first.
   */
  const settle = (dt: number) => {
    const y = scrollY, moved = y - seenY; seenY = y; speed += (moved / dt - speed) * (1 - Math.exp(-dt * 24)); if (Math.abs(moved) > 0.6) { if (!glide) way = moved > 0 ? 1 : -1; still = 0; } else still += dt;
    if (glide || held || veilTo || quiet) return; const since = performance.now() / 1000 - wheeled, rolling = lenis && since > 0.13 && since < 1.6 && Math.abs(speed) < innerHeight; if (!rolling && still < 0.13) return;
    const p = storyAt(y), k = RESTS.findIndex(([a, b], i) => p > b && p < (RESTS[i + 1]?.[0] ?? a)); if (k < 0) return;
    const to = way > 0 ? RESTS[k + 1][0] + 0.006 : RESTS[k][1] - 0.006, d = Math.abs(scrollAt(to) - y) / innerHeight; glideTo(scrollAt(to), 0.55 + Math.min(1.7, d * 0.95), rolling ? speed : 0);
  };
  /** Near places are walked to; for far ones the mist closes and opens again somewhere else. */
  const go = (to: number) => {
    drop(); const d = Math.abs(to - s); if (d < 0.75) { glideTo(scrollAt(to), 0.8 + d * 1.6); return; }
    veilTo = 1; onVeil = () => { jumpTo(scrollAt(to)); s = to; leap = 2; };
  };
  listen(document, 'click', (e: MouseEvent) => {
    if (e.defaultPrevented || e.button || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
    const a = (e.target as Element).closest<HTMLElement>('a[href^="#"]'); if (!a) return; const id = a.getAttribute('href')!.slice(1), to = REST[id as keyof typeof REST]; if (to === undefined) return;
    e.preventDefault(); history.pushState(null, '', id === 'top' ? location.pathname + location.search : `#${id}`); go(to);
  });
  listen(window, 'popstate', () => { const id = location.hash.slice(1) as keyof typeof REST; go(REST[id] ?? 0); });
  arrows.forEach((b) => listen(b, 'click', () => { const k = clamp(sites.items.filter((x) => s >= x.at).length - 1 + Number(b.dataset.step), 0, sites.items.length - 1), w = (sites.items[1].at - 4.985); go(4.985 + w * (k + 0.45)); }));
  // tabbing into a sheet that is still folded walks there first
  listen(document, 'focusin', (e: FocusEvent) => { const t = e.target as HTMLElement; if (!t.matches?.(':focus-visible')) return; const p = parts.find((x) => x.e.contains(t)); if (!p) return; const turn = t.closest<HTMLElement>('.turn[data-at]'), i = turn ? p.turns.findIndex((x) => x.e === turn) : -1; if (p.open && (i < 0 || i === p.turn)) return; const at = i >= 0 ? Math.max(p.on, p.turns[i].at) + 0.05 : Math.max(0, p.on) + 0.08; jumpTo(scrollAt(at)); });

  // ---- the pointer: looks around, moves the petals, presses screens and water
  const ptr = { x: 0, y: 0, tx: 0, ty: 0, dx: 0, dy: 0, used: false }; let probe = 0, over: string | null = null;
  const at = (e: { clientX: number; clientY: number }): [number, number] => [(e.clientX / cw) * 2 - 1, 1 - (e.clientY / ch) * 2];
  listen(window, 'pointermove', (e: PointerEvent) => { const [x, y] = at(e); ptr.dx += x - ptr.tx; ptr.dy += y - ptr.ty; ptr.tx = x; ptr.ty = y; if (e.pointerType === 'mouse') { ptr.used = true; probe = 1; } }, { passive: true });

  const pond = document.querySelector<HTMLElement>('[data-pond]'), answer = document.querySelector<HTMLOutputElement>('[data-answer]'); let asked = -1, wait = 0; let clock = 0;
  const ask = (x: number, z: number) => { if (asked >= 0) return; world.places.pond.ripple(x, z, clock, 1.25, '#fff1dc'); asked = clock; wait = Number(pond?.querySelector<HTMLInputElement>('input:checked')?.value ?? calling.pond.fast); if (answer) answer.setAttribute('aria-live', 'off'); };
  const listenForAnswer = () => {
    if (asked < 0 || !answer) return; const d = clock - asked; answer.textContent = `${Math.min(d, wait).toFixed(1)} s`;
    if (d >= wait) { answer.setAttribute('aria-live', 'polite'); answer.textContent = `${wait.toFixed(1)} s`; asked = -1; const c = world.places.stones.seat; world.greet(clock); [0, 0.16, 0.32].forEach((k, i) => world.places.pond.ripple(c.x, c.z, clock + k, 1.5 - i * 0.3, '#ffd29a')); }
  };
  listen(canvas, 'click', (e: MouseEvent) => { const hit = world.pick(...at(e)); if (!hit) return; if ('water' in hit) ask(...hit.water); else if (hit.pic.href) window.open(hit.pic.href, '_blank', 'noopener'); });
  const askButton = document.querySelector('[data-ask]'); if (askButton) listen(askButton, 'click', () => ask(world.cam.position.x + 3.4, world.cam.position.z - 6.5));
  pond?.querySelectorAll('input').forEach((i) => listen(i, 'change', () => { asked = -1; if (answer) answer.textContent = '0.0 s'; }));

  // ---- the letter lies on the unfolded crane. The sheet is parallel to the picture there, so a flat transform fits it exactly
  const letter = document.querySelector<HTMLElement>('.letter'); let side = 0;
  const lay = () => {
    if (!letter) return; const [p0, p1, p2, p3] = world.corners(cw, ch), ax = [(p1[0] - p0[0] + p2[0] - p3[0]) / 2, (p1[1] - p0[1] + p2[1] - p3[1]) / 2], ay = [(p3[0] - p0[0] + p2[0] - p1[0]) / 2, (p3[1] - p0[1] + p2[1] - p1[1]) / 2], want = Math.round((Math.hypot(ax[0], ax[1]) + Math.hypot(ay[0], ay[1])) / 2);
    if (Math.abs(want - side) > 6) { side = want; letter.style.setProperty('--w', `${side}px`); }
    const x = (p0[0] + p1[0] + p2[0] + p3[0]) / 4 - (ax[0] + ay[0]) / 2, y = (p0[1] + p1[1] + p2[1] + p3[1]) / 4 - (ax[1] + ay[1]) / 2;
    letter.style.transform = `matrix(${[ax[0] / side, ax[1] / side, ay[0] / side, ay[1] / side, x, y].map((v) => +v.toFixed(5)).join(',')})`;
  };
  const time = document.querySelector<HTMLTimeElement>('[data-clock] time'), tell = () => { if (!time) return; time.textContent = new Intl.DateTimeFormat('en-IN', { timeZone: 'Asia/Kolkata', hour: 'numeric', minute: '2-digit' }).format(new Date()); time.closest<HTMLElement>('[data-clock]')!.hidden = false; };
  tell(); const minute = setInterval(tell, 20000); off.push(() => clearInterval(minute));

  // ---- keep it smooth: trade sharpness for frames, and take it back when there is room
  const pace = { n: 0, sum: 0, bad: 0, last: 0, tries: 0 };
  const adapt = (dt: number, now: number) => {
    if (dt > 0.25) { pace.n = pace.sum = 0; return; } pace.n++; pace.sum += dt; if (pace.n < 40) return; const avg = pace.sum / pace.n; pace.n = pace.sum = 0;
    const floor = coarse ? 0.62 : 0.55;
    if (avg > 1 / 50 && sharp > floor) { if (pace.bad && avg > pace.bad * 0.96 && ++pace.tries > 2) { sharp = 1; pace.bad = 0; pace.tries = -99; fit(); return; } pace.bad = avg; sharp = Math.max(floor, sharp * 0.85); pace.last = now; fit(); }
    else if (avg < 1 / 57 && sharp < 1 && now - pace.last > 9 && pace.tries > -1 && pace.tries < 1) { sharp = Math.min(1, sharp * 1.12); pace.last = now; pace.tries++; fit(); }
  };

  const focus = () => { if (tier === 'low') return null; if (s >= 4.985 && s < 5.99) return sites.items[Math.max(0, sites.items.filter((x) => s >= x.at).length - 1)].id; return s >= 6 && s < 7 ? 'readora' : null; };
  let raf = 0, last = 0, rate = 1.12, born = 0, leap = 0;
  let odd = false;
  const frame = (ms: number) => {
    raf = requestAnimationFrame(frame);
    // a phone lying still on a table does not need 60 frames a second of falling petals
    const calm = coarse && still > 7 && world.intro.t === null && asked < 0; odd = !odd; if (calm && odd) return;
    const t = ms / 1000, dt = Math.min(0.1, Math.max(0.0001, t - last)), real = t - last; last = t; clock = t; lenis?.raf(ms); runGlide(dt); settle(dt);
    // position
    const goal = storyAt(scrollY); if (veilTo === 0 && Math.abs(goal - s) > 1.3) { s = goal; veil = 1; leap = 2; } world.atOnce = leap-- > 0; if (!onVeil) { s += (goal - s) * (1 - Math.exp(-dt * (coarse ? 9 : 16))); if (Math.abs(goal - s) < 1e-5) s = goal; }
    veil += clamp(veilTo - veil, -dt * 1.5, dt * 3.4); if (veilTo === 1 && veil >= 1) { onVeil?.(); onVeil = null; veilTo = 0; } world.mist = veil * veil * (3 - 2 * veil);
    // the opening
    if (world.intro.t !== null) { rate += ((s > 0.12 ? 3.2 : 1.12) - rate) * (1 - Math.exp(-dt * 6)); world.intro.t += dt * rate; if (quiet && world.intro.t > 2.75) hello(); }
    // pointer
    const e = 1 - Math.exp(-dt * 5.5); if (ptr.used) { ptr.x += (ptr.tx - ptr.x) * e; ptr.y += (ptr.ty - ptr.y) * e; } else { ptr.x = Math.sin((t - born) * 0.31) * 0.42; ptr.y = Math.sin((t - born) * 0.23) * 0.3; }
    world.nudge.x = ptr.x; world.nudge.y = ptr.y; world.wind(ptr.tx, ptr.ty, ptr.dx, ptr.dy, dt); ptr.dx = ptr.dy = 0;
    words(s); listenForAnswer(); world.seek(s, t); world.places.pics.update(world.cam.position, dt, focus()); world.render(t); if (s > 8.45) lay();
    if (probe && ++probe > 4) { probe = 0; const hit = world.pick(ptr.tx, ptr.ty), id = hit ? ('water' in hit ? 'water' : hit.pic.href ? hit.pic.id : null) : null; if (id !== over) { over = id; canvas.style.cursor = id ? 'pointer' : ''; world.places.pics.list.forEach((p) => { p.hover = p.id === id; }); } }
    if (world.intro.t === null && !calm) adapt(real, t);
  };
  const hello = () => { quiet = false; root.dataset.ready = ''; world.places.pics.ahead = true; };

  // ---- grow everything once behind the mist, so nothing has to be prepared while you walk
  await world.warm([1.4, 2.4, 3.4, 4.4, 5.4, 6.4, 7.5, 8.7, s], (p) => progress(0.7 + p * 0.3));
  // a first guess at the sharpness this device can carry, before anyone sees a frame
  world.seek(s, 0); sharp = clamp(Math.sqrt((coarse ? 11 : 14.5) / Math.max(1, world.cost())), coarse ? 0.7 : 0.62, 1); if (sharp < 1) fit(); world.seek(s, 0); world.atOnce = false;
  await drawn; if (gone()) { off.forEach((f) => f()); world.dispose(); return () => {}; }
  const params = new URLSearchParams(location.search), fresh = s < 0.1 && !params.has('quick'); if (fresh) { const r = mist.querySelector('.mist-sheet')!.getBoundingClientRect(); world.intro.px = r.width / ch; world.intro.t = -0.42; } else { veil = 1; hello(); }
  last = performance.now() / 1000; born = last; raf = requestAnimationFrame(frame); requestAnimationFrame(() => requestAnimationFrame(() => mist.classList.add('gone')));

  let wide = innerWidth, high = innerHeight;
  listen(window, 'resize', () => { if (innerWidth === wide && coarse && Math.abs(innerHeight - high) < 160) return; wide = innerWidth; high = innerHeight; const keep = onVeil ? storyAt(scrollY) : s; glide = null; fit(); lenis?.resize(); measure(); place(); side = 0; jumpTo(scrollAt(keep)); });
  listen(document, 'visibilitychange', () => { cancelAnimationFrame(raf); if (!document.hidden) { last = performance.now() / 1000; raf = requestAnimationFrame(frame); } else world.places.pics.update(world.cam.position, 0.016, null); });
  listen(canvas, 'webglcontextlost', (e: Event) => { e.preventDefault(); const c = chapters[Math.min(chapters.length - 1, Math.floor(s))]; leave(); requestAnimationFrame(() => document.querySelector(`[data-ch="${c.i}"]`)?.scrollIntoView()); });
  if (params.has('bench')) Object.assign(window, { __w: world, __walk: { get s() { return s; }, get sharp() { return sharp; }, tier, scrollAt, storyAt, jump: (v: number) => { jumpTo(scrollAt(v)); s = v; } } });

  return () => { cancelAnimationFrame(raf); off.forEach((f) => f()); lenis?.destroy(); world.dispose(); };
};
