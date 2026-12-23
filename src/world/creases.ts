import creaseData from './data/creases.json';

/** The fold lines of the crane, from the centre outward, as [x0, y0, x1, y1] on a unit sheet. Kept free of three.js so the loader can draw them first. */
export const CREASES = creaseData as [number, number, number, number][];
/** `upTo` runs 0 to 1 and draws only the first part of the pattern. */
export const drawCreases = (g: CanvasRenderingContext2D, s: number, upTo: number, style: string, width: number) => {
  g.strokeStyle = style; g.lineWidth = width; g.lineCap = 'round'; const n = CREASES.length, soft = 16; g.beginPath();
  CREASES.forEach(([a, b, c, d], i) => {
    const k = Math.min(1, Math.max(0, (upTo * (n + soft) - i) / soft)); if (k <= 0) return;
    const flip = (c - 0.5) ** 2 + (d - 0.5) ** 2 < (a - 0.5) ** 2 + (b - 0.5) ** 2, [x0, y0, x1, y1] = flip ? [c, d, a, b] : [a, b, c, d];
    g.moveTo(x0 * s, y0 * s); g.lineTo((x0 + (x1 - x0) * k) * s, (y0 + (y1 - y0) * k) * s);
  });
  g.stroke();
};
