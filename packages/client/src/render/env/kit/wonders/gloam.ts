import { mulberry32, type Rng } from '@frontier/shared';
import { block, finely, join, loft, rock, tube, warp, xf, type Paint, type Poly, type V3 } from '../../../materials/geo/index.ts';
import { bole, card, cards, polar, ridges, evenly, type Girth } from '../biomes/shapes.ts';
import { iron, plank, rope, timber, type Detail } from '../carpentry.ts';
import { vine } from '../curve.ts';
import { part, type Prop } from '../prop.ts';

/** Gloamwood: what is left when nobody has burnt it yet, and what is left when somebody has. By the name of the kind (shared/realm/wonders/kinds.ts). */
const TAU = Math.PI * 2;
/** Nobody has ever cut it, so its bark is whole: as dark as a wet slate, and paler only where the sky lies on it. */
const UNLIT: Paint = { c: (f) => (f.ny > 0.5 ? '#3a3a47' : f.g % 7 === 0 ? '#312e3a' : f.g % 3 ? '#211f29' : '#292631'), v: 0.07, top: 0.16, surf: 'bark' };
interface End { at: V3; a: number; up: number; /** 0 the last of it, 1 where one stops looking from afar. */ depth: number }
interface Arm { p: V3[]; w: number[]; far: boolean }

/** One arm and whatever comes off it, crooked the way old wood is: it has gone up, thought better of it, and gone up again. */
function grow(r: Rng, from: V3, a: number, rise: number, len: number, w: number, depth: number, out: Arm[], ends: End[]): void {
  const n = depth > 1 ? 5 : depth ? 4 : 3, p: V3[] = [from], ws = [w]; let [x, y, z] = from, turn = a, up = rise;
  for (let i = 1; i <= n; i++) {
    const l = len / n; turn += (r() - 0.5) * 0.75; up += (r() - 0.42) * 0.5 - (i === 2 ? 0.18 : 0); up = Math.max(-0.15, Math.min(1.35, up));
    x += Math.sin(turn) * Math.cos(up) * l; z += Math.cos(turn) * Math.cos(up) * l; y += Math.sin(up) * l; p.push([x, y, z]); ws.push(w * (1 - 0.66 * (i / n) ** 1.1));
    if (depth > 0 && i > 1 && i < n && r() > (depth > 1 ? 0.12 : 0.42)) { const s = (i % 2 ? 1 : -1) * (0.6 + r() * 0.6); grow(r, [x, y, z], turn + s, up * 0.7 + 0.28 + r() * 0.2, len * (0.5 + r() * 0.18), ws[i]! * 0.72, depth - 1, out, ends); }
  }
  out.push({ p, w: ws, far: depth > 0 });
  if (depth > 0) for (const s of [-1, 1]) grow(r, [x, y, z], turn + s * (0.35 + r() * 0.3), up + 0.12 * s + 0.1, len * (0.42 + r() * 0.15), ws[n]! * 0.85, depth - 1, out, ends); 
  ends.push({ at: [x, y, z], a: turn, up, depth });
}
/** The last tree nobody has tapped. So much larger than anything near it that one takes it for the hill. It has no light in it, no leaf, and no scar. */
export function unlitTree(_v: number, d: Detail): Prop {
  const r = mulberry32(2207), arms: Arm[] = [], ends: End[] = [];
  // It stands on its own roots as on a hill, leans a little to the lake, and parts above the height of a house.
  const line: Girth[] = [[-2.4, 9.4, 0, 0.42], [0.1, 7.7, 0, 0.42], [1.2, 6.5, 0.1, 0.44], [2.8, 5.7, 0.2, 0.46], [4.8, 5.0, 0.45, 0.46], [7.4, 4.5, 0.8, 0.44], [10, 4.1, 1.2, 0.42], [13.2, 4.3, 1.9, 0.4], [15.4, 3.6, 2.5, 0.3], [18.2, 2.6, 2.6, 0.2], [21.4, 1.8, 2.2, 0.1]].map(([y, q, x, k]): Girth => ({ p: [x!, y!, x! * 0.35], r: q!, k: k! }));
  const trunk = bole(d ? line.filter((_, i) => i % 2 === 0) : line, d ? evenly(8) : ridges(r, 9, 0.24));
  for (const [i, [a, y, rise, len, w]] of ([[0.35, 11.4, 0.36, 20, 1.9], [1.55, 13.2, 0.5, 19, 1.75], [2.75, 12.2, 0.34, 20, 1.8], [3.95, 14.2, 0.62, 18, 1.6], [5.1, 12.8, 0.4, 21, 1.85], [0.95, 16.6, 0.8, 15, 1.35], [3.2, 17.6, 0.88, 14.5, 1.25], [5.4, 18.2, 0.84, 14, 1.2], [2.2, 21, 1.2, 12.5, 1.5]] as const).entries()) {
    const s = line.reduce((b, g) => (Math.abs(g.p[1] - y) < Math.abs(b.p[1] - y) ? g : b)); grow(mulberry32(90 + i * 7), [s.p[0] + Math.sin(a) * s.r * 0.35, y, s.p[2] + Math.cos(a) * s.r * 0.35], a, rise, len, w, 2, arms, ends);
  }
  const wood = arms.filter((q) => !d || q.far).map((q) => (d ? tube([q.p[0]!, q.p[q.p.length >> 1]!, q.p[q.p.length - 1]!], [q.w[0]!, q.w[q.w.length >> 1]!, q.w[q.w.length - 1]! * 0.7], 3) : finely('plain', () => (q.w[0]! > 1.05 ? vine(q.p, q.w, 9, 2) : tube(q.p, q.w, q.far ? 5 : 3)))));
  // Roots as thick as a man is high. The larger ones come out of the ground a second time.
  const m = d ? 6 : 9, feet: Poly[] = Array.from({ length: m }, (_, i) => {
    const q = mulberry32(300 + i * (d ? 2 : 1)), a = (i / m) * TAU + q() * 0.45, b = a + (q() - 0.5) * 1.1, k = 13 + q() * 8, t = 1.15 + q() * 0.55, path: V3[] = [polar(a, 3.2, 5.6), polar(a, 5.9, 3.1), polar(a, 8.4, 1.25), polar(a * 0.6 + b * 0.4, k * 0.66, 0.42), polar(b, k * 0.88, i % 3 ? -0.15 : 0.3), polar(b + (q() - 0.5) * 0.3, k * 1.08, -1.2)], w = [t * 1.3, t * 1.12, t * 0.8, t * 0.5, t * 0.34, 0.06];
    return finely('plain', () => (d ? tube(path, w, 4) : vine(path, w, 7, 2)));
  });
  const out: Prop = [part(join(trunk, ...wood, ...feet), { ...UNLIT, fade: [0, 9, 0.72] })];
  // What it has instead of leaves: the finest of its wood.
  const twigs = cards();
  for (const e of ends) { if (e.depth !== d) continue; const s = (d ? 7.8 : 3.5) * (0.8 + r() * 0.5), y = 0.35 + e.up * 0.6; for (const q of d ? [0] : [-0.95, 0.05, 0.9]) { const a = e.a + q + (r() - 0.5) * 0.4, back = s * (0.1 + Math.abs(q) * 0.28), k = q ? 0.85 + r() * 0.25 : 1.15; card('fan', [e.at[0] - Math.sin(e.a) * back, e.at[1] - y * back, e.at[2] - Math.cos(e.a) * back], [Math.sin(a), y + r() * 0.3, Math.cos(a)], [Math.cos(a + 0.6), 0.2 + r() * 0.9, -Math.sin(a + 0.6)], s * k * 0.78, s * k, twigs); } }
  out.push(part(twigs, { c: '#26242e', v: 0.08, top: 0, round: [1.5, 20, 0.5] })); if (d) return out;
  // One acorn in ninety years. This is where the wood has closed over a place that somebody only leant against.
  const at = (a: number, y: number, k: number): V3 => { const g = line.reduce((b, q) => (Math.abs(q.p[1] - y) < Math.abs(b.p[1] - y) ? q : b)); return [g.p[0] + Math.sin(a) * g.r * k, y, g.p[2] + Math.cos(a) * g.r * k]; };
  out.push(part(join(...[[0.2, 5.6, 1.1], [1.7, 7.8, 0.8], [3.4, 6.2, 1.2], [4.9, 8.6, 0.9]].map(([a, y, s]) => xf(rock(r, s!, { detail: 0, cuts: 0, rough: 0.12 }), { p: at(a!, y!, 0.96), s: [1, 1.25, 0.6], r: [0, a!, 0] }))), UNLIT));
  return out;
}
/** What the Chandlery has brought: a boring bar as long as a mast, on trestles, with a wheel for six. The bit has gone blunt on it, and there is not a mark on the bark. */
export function boringBar(_v: number, d: Detail): Prop {
  const n = d ? 7 : 14, wheel: Poly[] = Array.from({ length: d ? 4 : 8 }, (_, i) => xf(block(0.14, 3.5, 0.14, { y0: -1.75 }), { r: [0, 0, (i / (d ? 4 : 8)) * Math.PI], p: [0, 2.05, 2.6] }));
  const ring = tube(Array.from({ length: n + 1 }, (_, i): V3 => [Math.sin((i / n) * TAU) * 1.45, 2.05 + Math.cos((i / n) * TAU) * 1.45, 2.6]), [0.1], d ? 3 : 5), legs = [-2.2, 1.2, 4.2].flatMap((z) => [-1, 1].map((s) => tube([[s * 1.15, -0.6, z], [s * 0.12, 2.25, z]], [0.14, 0.11], d ? 4 : 6)));
  const screw = loft(Array.from({ length: d ? 4 : 9 }, (_, i) => ({ y: i * (d ? 0.62 : 0.24), r: 0.3 - i * (d ? 0.07 : 0.03) + (i % 2) * 0.1 })), { n: d ? 5 : 8 });
  const out: Prop = [part(join(...wheel, ring, ...legs, xf(block(0.34, 0.3, 7.6), { p: [0, 0.35, 1] })), timber), part(join(tube([[0, 2.05, 5.4], [0, 2.05, -3.4]], [0.17, 0.17], d ? 5 : 8), xf(screw, { r: [-Math.PI / 2, 0, 0], p: [0, 2.05, -3.2] })), iron)]; if (d) return out;
  return [...out, part(join(xf(block(1.6, 0.9, 1.1, { y0: 0, bev: 0.05 }), { p: [2.3, 0, 0.4], r: [0, 0.3, 0] }), xf(block(0.7, 0.5, 0.7, { y0: 0, bev: 0.04 }), { p: [2.4, 0.9, 0.3], r: [0, 0.7, 0] })), plank), part(rope([[-1.3, 1.2, 2.6], [-1.9, 0.3, 3.4], [-2.6, 0.06, 4.6], [-2.2, 0.06, 5.4], [-1.4, 0.06, 5]], 0.05), { c: '#8d7a56', v: 0.06, surf: 'none' })];
}

/** Nothing here has a light. That is what it is about. */
export const GLOAM_LIT = {} as const;
export const GLOAM = { unlit_tree: { variants: 1, build: unlitTree }, boring_bar: { variants: 1, build: boringBar } } as const;
