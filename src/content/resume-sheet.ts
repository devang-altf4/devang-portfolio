import { caseStudies, profile, readora, timeline } from './site';

/**
 * The résumé as it is printed on the sheet the crane is folded from. Same facts as the page, set in type on a square.
 * Everything is measured in fractions of the sheet, so the loader and the 3D paper draw exactly the same thing.
 */
export const drawResume = (g: CanvasRenderingContext2D, s: number, font: { display: string; body: string }) => {
  const M = 0.075, INK = '#1d1a22', SOFT = '#5b5562', px = (v: number) => v * s; g.textBaseline = 'alphabetic';
  const type = (size: number, weight = 400, color = INK, family = font.body) => { g.font = `${weight} ${px(size)}px ${family}`; g.fillStyle = color; };
  /** Sets a paragraph and returns the y below it. */
  const text = (t: string, x: number, y: number, w: number, lead: number) => { let line = ''; for (const word of t.split(' ')) { const next = line ? `${line} ${word}` : word; if (g.measureText(next).width > px(w) && line) { g.fillText(line, px(x), px(y)); y += lead; line = word; } else line = next; } g.fillText(line, px(x), px(y)); return y + lead; };
  const right = (t: string, x: number, y: number) => { g.textAlign = 'right'; g.fillText(t, px(x), px(y)); g.textAlign = 'left'; };
  const rule = (y: number, x0 = M, x1 = 1 - M) => { g.strokeStyle = INK; g.lineWidth = Math.max(0.75, px(0.0014)); g.beginPath(); g.moveTo(px(x0), px(y)); g.lineTo(px(x1), px(y)); g.stroke(); };

  type(0.083, 400, INK, font.display); g.fillText(profile.name, px(M - 0.004), px(0.152));
  type(0.0245, 500); g.fillText('Software engineer. AI agents, real-time voice, mobile apps and the web.', px(M), px(0.2));
  type(0.0178, 400, SOFT); g.fillText(`${profile.location}   ${profile.email}   devangbuilds.me   github.com/devang-altf4`, px(M), px(0.232)); rule(0.262);

  const L = M, LW = 0.5, R = 0.645, RW = 1 - M - R, head = (t: string, x: number, y: number) => { type(0.0215, 400, INK, font.display); g.fillText(t, px(x), px(y)); return y + 0.034; };
  let y = head('Experience', L, 0.308);
  timeline.filter((e) => e.bullets.length && e.title !== 'Open to work').forEach((e) => {
    type(0.0182, 700); g.fillText(e.title, px(L), px(y)); type(0.0155, 400, SOFT); right(e.when, L + LW, y); y += 0.0235; type(0.0162, 500, SOFT); g.fillText(e.where, px(L), px(y)); y += 0.026;
    type(0.0162); e.bullets.forEach((b) => { g.fillText('–', px(L), px(y)); y = text(b, L + 0.018, y, LW - 0.018, 0.0225) + 0.0035; }); y += 0.018;
  });
  let r = head('Projects', R, 0.308);
  [...caseStudies.map((c) => [c.name, c.stack.slice(0, 4).join(', ')]), [readora.name, readora.stack.slice(0, 4).join(', ')]].forEach(([n, k]) => { type(0.0182, 700); g.fillText(n, px(R), px(r)); type(0.0155, 400, SOFT); r = text(k, R, r + 0.0225, RW, 0.021) + 0.0125; });
  r = head('Recognition', R, r + 0.022); type(0.0162); timeline.filter((e) => 'marker' in e && (e.marker === 'employee' || e.marker === 'hackathon')).forEach((e) => { r = text(`${e.title}, ${e.when}`, R, r, RW, 0.022) + 0.007; });
  r = head('Education', R, r + 0.026); const ed = timeline[timeline.length - 1]; type(0.0162, 700); r = text(ed.title, R, r, RW, 0.022); type(0.0155, 400, SOFT); text(ed.where, R, r, RW, 0.021);
};

/** The two families as next/font names them, for canvas text. */
export const sheetFonts = () => { const st = getComputedStyle(document.documentElement); return { display: st.getPropertyValue('--font-display').trim() || 'sans-serif', body: st.getPropertyValue('--font-body').trim() || 'sans-serif' }; };
export const loadSheetFonts = () => { const f = sheetFonts(); return Promise.all([`400 40px ${f.display}`, `400 20px ${f.body}`, `500 20px ${f.body}`, `700 20px ${f.body}`].map((d) => document.fonts.load(d))).catch(() => []); };
