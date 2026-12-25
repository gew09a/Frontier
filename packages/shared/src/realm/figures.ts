import { cos, sin } from '../exact.ts';
import { BOOKS } from './books.ts';
import type { Compass } from './draft.ts';
import type { Spot } from './ground.ts';
import { COMPASS } from './outline.ts';
import { planOf } from './plan.ts';

/**
 * Pictures cut into the turf of a hillside, as strokes: metres to the left of the middle as one looks up at it, and metres up
 * the picture. The same strokes are painted by the client (env/continent/ground.ts), and are where the grass is mown.
 */
type P = readonly [x: number, up: number];
export interface Figure { /** Half its width and height. */ half: readonly [number, number]; strokes: readonly (readonly P[])[] }
const oval = (x: number, y: number, rx: number, ry: number, n: number, from = 0, to = 1): P[] => Array.from({ length: n + 1 }, (_, i): P => { const a = (from + ((to - from) * i) / n) * Math.PI * 2; return [x + cos(a) * rx, y + sin(a) * ry]; });

/** Ninety paces from nose to tail, feet downhill. */
const EWE: Figure = {
  half: [50, 28],
  strokes: [
    // Back and belly in one go, open at the neck.
    oval(-6, 5, 29, 15, 18, 0.03, 0.9),
    // Neck, poll, brow, nose, jaw, and back into the chest. She looks down at whoever comes: up by the ridge a head would be a line.
    [[22.6, 9], [28, 13.4], [34, 12.4], [39.6, 6], [44.6, -3.4], [42, -8], [36.4, -6.6], [30.4, -1.4], [18, -4.4]],
    // The ear, and the eye one does not walk across.
    [[29, 13], [23.4, 19], [21, 15.4]], [[36, 4.2], [36.8, 3.2]],
    [[-26, -6], [-28.4, -13], [-28, -21]], [[-15, -9], [-16, -15], [-15, -22.4]], [[4, -9.6], [4.4, -15], [3.4, -22.4]], [[14, -6.6], [17, -13], [16.6, -21]],
    [[-34.6, 8], [-41, 6], [-44, -0.6]],
    // Three curls of fleece.
    oval(-20, 6, 4.8, 5, 6, 0.1, 0.8), oval(-6, 8, 5.2, 5.2, 6, 0.1, 0.8), oval(8, 5, 4.8, 5, 6, 0.1, 0.8),
  ],
};
const FIGURES = { ewe: EWE } as const;
export type FigureName = keyof typeof FIGURES;

/** What an author says about a picture: which one, where its top points (uphill, or nobody sees it), and how large. */
export interface FigureDraft { of: FigureName; top: Compass; size?: number; /** How much longer it is cut up the hill than it is meant to look: from below a slope is seen from the side, and all such figures are drawn out (1.6 to 2.4). */ drawn?: number }
/** From metres in the picture to the land. Seen from below its first axis runs to the left, so that nobody is drawn the wrong way round. */
const onLand = (d: FigureDraft, at: Spot): ((x: number, y: number) => Spot) => { const a = COMPASS[d.top], ux = sin(a), uz = cos(a), k = d.size ?? 1, up = k * (d.drawn ?? 1); return (x, y) => ({ x: at.x + uz * x * k + ux * y * up, z: at.z - ux * x * k + uz * y * up }); };
/** Every stroke as world positions, for a figure whose place has its middle here. */
export function strokesAt(d: FigureDraft, at: Spot): Spot[][] { const to = onLand(d, at); return FIGURES[d.of].strokes.map((s) => s.map(([x, y]) => to(x, y))); }
/** The box it lies in, along the axes of the land. */
export function groundOfFigure(d: FigureDraft, at: Spot): { x: number; z: number; hx: number; hz: number } { const to = onLand(d, { x: 0, z: 0 }), [w, h] = FIGURES[d.of].half, l = [to(w, h), to(-w, h), to(w, -h), to(-w, -h)]; return { x: at.x, z: at.z, hx: Math.max(...l.map((p) => p.x)), hz: Math.max(...l.map((p) => p.z)) }; }
/** Where nothing may grow, or she lies there for herself: her `own` ground, on which nothing stands either, and a fan down the hill, wider with every step. */
export function openGround(d: FigureDraft, at: Spot): (Spot & { r: number; own: boolean })[] {
  const to = onLand(d, at), k = d.size ?? 1, up = k * (d.drawn ?? 1), [w, h] = FIGURES[d.of].half, out: (Spot & { r: number; own: boolean })[] = [];
  for (let y = h; y > -VIEW_M / up; y -= 20 / up) { const wide = w + 6 + Math.max(0, -y - h) * up * 0.3; for (let x = -wide; x <= wide; x += 20 / k) out.push({ ...to(x, y), r: 15, own: y > -h && Math.abs(x) < w }); }
  return out;
}
/** How far down the hill the wood stays away. */
const VIEW_M = 290;
/** The spot from which one is meant to look at her. */
export const beforeFigure = (d: FigureDraft, at: Spot, far: number): Spot => onLand({ ...d, size: 1, drawn: 1 }, at)(0, -far);

/** All there are on the land. */
export function figuresOnLand(): { box: ReturnType<typeof groundOfFigure>; strokes: Spot[][] }[] {
  return BOOKS.flatMap((b) => Object.entries(b.draft.areas).flatMap(([name, a]) => { const o = a.figure && planOf(b.id)?.places.get(`${b.id}:${name}`)?.outline; return o ? [{ box: groundOfFigure(a.figure!, o), strokes: strokesAt(a.figure!, o) }] : []; }));
}
