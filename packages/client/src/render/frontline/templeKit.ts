import { mulberry32 } from '@frontier/shared';
import { STEPPED, stairOf, steppedTier, type Stepped } from '@frontier/shared/frontline';
import { block, join, loft, rock, xf, type Paint, type Poly, type V3 } from '../materials/geo/index.ts';
import type { Detail } from '../env/kit/carpentry.ts';
import { part, type Prop } from '../env/kit/prop.ts';
import { BLACKSTONE, IRON, STAIN, TUSK, banner, basket, cone, flames, greatTusk } from './empireKit.ts';
import { tusk } from './nativeKit.ts';

/**
 * The two mountains of steps the Vhar burn their fires on: `vhar_pyre` in a camp, `vhar_temple` in a town, higher than anything else there. Both come from the numbers in
 * shared/frontline/stepped.ts, because one walks up there: whoever draws them anew keeps to those. The cold ones are ours: the fire is out, our cloth hangs down the front.
 */
const DARK: Paint = { c: '#1d191b', v: 0.05, top: 0.1, surf: 'stone' }, OURS = '#264d66', ASH: Paint = { c: '#3b3735', v: 0.12, top: 0.1, surf: 'none' };
/** Under the stair: solid down to the ground, between `x0` and `x1`. */
function ramp(s: Stepped, x0: number, x1: number, sink = 1.4): Poly {
  const { top, foot } = stairOf(s), side = (x: number): number[] => [x, s.high, top, x, 0, foot, x, -sink, foot, x, -sink, top];
  // 0 to 3 to the left, 4 to 7 to the right: head, toe, under the toe, under the head.
  return { p: [...side(x0), ...side(x1)], f: [0, 2, 1, 0, 3, 2, 4, 5, 6, 4, 6, 7, 0, 1, 5, 0, 5, 4, 1, 2, 6, 1, 6, 5, 0, 4, 7, 0, 7, 3], g: [0, 0, 1, 1, 2, 2, 3, 3, 4, 4] };
}
export function mountain(kind: 'vhar_pyre' | 'vhar_temple', cold: boolean, d: Detail): Prop {
  const s = STEPPED[kind]!, great = kind === 'vhar_temple', r = mulberry32(great ? 41 : 97), out: Prop = [], th = s.high / s.tiers, { top, foot } = stairOf(s), at = (y: number): number => foot - y / s.steep, core: Poly[] = [], stones: Poly[] = [], lip: Poly[] = [], fangs: Poly[] = [];
  for (let k = 0; k < s.tiers; k++) {
    const { hx, hz, top: y } = steppedTier(s, k), y0 = y - th, inset = d ? 0 : great ? 0.5 : 0.3; core.push(xf(block((hx - inset) * 2, th + (k ? 0 : 1.6) - 0.04, (hz - inset) * 2, { y0: k ? y0 : -1.6 }), { p: [0, 0, s.back] }));
    /** Along the side `e`, front first: so far to its right, so far out, so high. */
    const on = (e: number, u: number, v: number, h: number): V3 => { const c = Math.cos(e * 1.5708), n = Math.sin(e * 1.5708); return [c * u + n * v, h, s.back - n * u + c * v]; };
    // Great blocks round the core, no two of them flush.
    const rows = great ? 2 : 1, bh = th / rows, sink = 1.5, t = inset + 0.5; if (!d) for (let q = 0; q < rows; q++) for (let e = 0; e < 4; e++) {
      const [w, deep] = e % 2 ? [hz, hx] : [hx, hz], m = Math.max(2, Math.round((w * 2) / (bh * (great ? 2.1 : 1.6)))), L = (w * 2) / m, low = !k && !q; for (let i = 0; i < m; i++) { const u = (i + 0.5) * L - w; if (e === 0 && Math.abs(u) < s.curb - L * 0.3) continue; stones.push(xf(block(L * 0.985, bh * 0.985 + (low ? sink : 0), t, { y0: y0 + q * bh - (low ? sink : 0) }), { p: on(e, u, deep - t / 2 + (r() - 0.45) * (great ? 0.14 : 0.08), 0), r: [0, e * 1.5708, 0] })); }
    }
    // A lip of iron with thorns on it, and something with a point at every corner.
    for (let e = 0; e < 4; e++) { const [w, deep] = e % 2 ? [hz, hx] : [hx, hz]; for (const half of e === 0 ? [-1, 1] : [0]) { const l = half ? w - s.curb : w * 2, c = half * (s.curb + l / 2), m = d ? -1 : Math.max(2, Math.round(l / (th * 0.62))); lip.push(xf(block(l, th * 0.09, th * 0.12), { p: on(e, c, deep + 0.05, y - th * 0.05), r: [0, e * 1.5708, 0] })); for (let i = 0; i <= m; i++) { const u = c - l / 2 + (l * i) / m; lip.push(cone(on(e, u, deep + 0.05, y - th * 0.05), on(e, u, deep + th * 0.24, y + th * 0.16), th * 0.036, 4)); } } }
    for (const a of [-1, 1]) for (const b of [-1, 1]) { const g = th * (k ? 0.95 : 1.25), q = (o: number, h: number): V3 => [a * (hx + o * 0.7), y + h, s.back + b * (hz + o * 0.7)]; fangs.push(tusk([q(-0.25 * th, -0.15 * th), q(0.22 * g, 0.02 * g), q(0.42 * g, 0.36 * g), q(0.3 * g, 0.86 * g)], g * 0.085, d)); }
  }
  out.push(part(join(...core), d ? BLACKSTONE : DARK), part(ramp(s, -s.curb, s.curb), BLACKSTONE), part(join(...lip), IRON), part(join(...fangs), TUSK)); if (stones.length) out.push(part(join(...stones), BLACKSTONE));
  // The walls under the stair go on with the courses of the mountain; and because everybody sees them from below, the longest cloth of all hangs there.
  const ledges: Poly[] = []; for (const e of [-1, 1]) { for (let k = 0; k < s.tiers - 1; k++) { const y = th * (k + 1), from = s.back + steppedTier(s, k).hz, to = at(y); if (to - from > 0.6) ledges.push(xf(block(0.34, th * 0.16, to - from), { p: [e * (s.curb + 0.05), y - th * 0.1, (from + to) / 2] })); }
    if (great && !cold) for (const [z, w, l, y] of ([[3.4, 5.2, 19, 27.5], [13.4, 3.8, 12, 17]] as const).map(([v, ...q]) => [s.back + s.foot[1] + v, ...q] as const)) out.push(...banner({ at: [e * (s.curb + 0.35), y, z], w, l, seed: z > 0 ? 71 : 73, wind: 0.012, flat: true, yaw: e * 1.5708 }, d), part(xf(block(w * 1.16, 0.26, 0.26), { p: [e * (s.curb + 0.3), y + 0.05, z], r: [0, 1.5708, 0] }), IRON)); }
  out.push(part(join(...ledges), BLACKSTONE));
  // The stair, too steep for old people; beside it the walls, and in them the channels.
  const long = Math.hypot(s.high, foot - top), lean = Math.atan2(s.high, foot - top); if (!d) { const n = Math.round(s.high / (great ? 0.75 : 0.42)), rise = s.high / n, run = (foot - top) / n; out.push(part(join(...Array.from({ length: n }, (_, i) => xf(block(s.stair * 2.02, rise * 1.5, run * 1.9), { p: [(r() - 0.5) * 0.03, (i + 1) * rise - rise * 0.75, foot - (i + 1) * run + run * 0.05] }))), { ...BLACKSTONE, c: (f) => (f.g % 5 === 1 ? '#5a5355' : f.ny > 0.7 ? '#534c4f' : '#3c363a') })); }
  const w = s.curb - s.stair, m = d ? 1 : s.tiers * 2, curb: Poly[] = [], wet: Poly[] = []; for (const e of [-1, 1]) { const x = e * (s.stair + w / 2); for (let i = 0; i < m; i++) { const t = (i + 0.5) / m; curb.push(xf(block(w * 0.98, w * 0.5, (long / m) * 0.985), { p: [x, s.high * t + w * 0.06, foot - (foot - top) * t], r: [lean, 0, 0] })); } wet.push(xf(block(w * 0.34, w * 0.1, long), { p: [x, s.high / 2 + w * 0.33, (foot + top) / 2 + w * 0.02], r: [lean, 0, 0] }), xf(loft([{ y: 0, r: w * 0.95 }, { y: w * 0.06, r: w * 0.85 }], { n: d ? 6 : 14 }), { p: [x, 0, foot + w * 0.6] })); }
  out.push(part(join(...curb), BLACKSTONE), part(join(...wet), cold ? BLACKSTONE : STAIN));
  const torches = great ? 8 : 4; for (const e of [-1, 1]) for (let i = 0; i < torches; i++) if (!d || i % 3 === 0) { const y = (s.high * i) / (torches - 0.6); out.push(...basket([e * (s.stair + w / 2), y + w * 0.36, at(y)], great ? 0.95 : 0.55, d, i * 2 + e + 3, !cold)); }
  for (const e of [-1, 1]) out.push(...greatTusk(e * (s.curb + (great ? 1.6 : 1)), foot - (great ? 0.6 : 0.2), great ? 13 : 6, e, d, e + 9));
  // Their cloth down the front, on both sides of the stair, from step to step; or ours, a pair of them.
  const hang = great ? ([[1, 13, 3.4], [3, 10.6, 2.9], [5, 8.5, 2.4]] as const) : ([[1, 4.3, 1.8]] as const); for (const e of [-1, 1]) for (const [k, u, b] of cold ? hang.slice(0, 1) : hang) { const { hz, top: y } = steppedTier(s, k); out.push(...banner({ at: [e * u, y - 0.1, s.back + hz + (great ? 0.5 : 0.25)], w: b, l: th * (great ? 1.75 : 1.6), seed: k * 5 + e + 50, wind: 0.02, flat: true, sign: !cold }, d).map((q) => (cold ? part(q.poly, { ...q.paint, c: OURS }) : q))); }
  // On top: the stone at the head of the stair, a claw of tusks, and what burns between them.
  const [cx, cz] = s.crown, F = s.back - cz * 0.24, claw = great ? 13.5 : 5, slab = great ? 1.1 : 0.62, y = s.high + (great ? 1.4 : 0.7), line: Poly[] = [];
  out.push(part(join(xf(block(cx * 0.62, slab, cz * 0.3, { y0: s.high }), { p: [0, 0, top - cz * 0.42] }), xf(block(cx * 0.7, y - s.high, cx * 0.7, { y0: s.high }), { p: [0, 0, F] })), BLACKSTONE), part(xf(block(cx * 0.5, 0.04, cz * 0.22, { y0: s.high + slab }), { p: [0, 0, top - cz * 0.42] }), STAIN));
  for (let i = 0; i < 7; i++) { const a = Math.PI + (i - 3) * 0.74, q = (o: number, h: number): V3 => [Math.sin(a) * cx * o, s.high + h * claw, s.back + Math.cos(a) * cz * o]; line.push(tusk([q(0.84, -0.04), q(1.06, 0.24), q(1.04, 0.55), q(0.78, 0.84), q(0.42, 1)], claw * 0.062, d)); } out.push(part(join(...line), { ...TUSK, c: (f) => (f.y < s.high + claw * 0.12 ? '#74603f' : f.y < s.high + claw * 0.36 ? '#b09d78' : '#d6c9a6') }));
  if (cold) out.push(part(xf(rock(mulberry32(3), cx * 0.3, { detail: d ? 0 : 1, cuts: 3, squash: [1, 0.3, 1] }), { p: [0, y, F] }), ASH));
  else out.push(flames([0, y - 0.1, F], great ? 10 : 4.4, d, great ? 3 : 5), part(xf(loft([{ y: 0, r: cx * 0.3 }, { y: great ? 0.5 : 0.25, r: cx * 0.22 }], { n: d ? 5 : 9 }), { p: [0, y, F] }), { c: '#e2571a', glow: 0.9, v: 0.12, top: 0, surf: 'none' }));
  return out;
}
/** Where its fire is, for whoever lights the ground, the smoke and the night by it. */
export const fireOf = (kind: 'vhar_pyre' | 'vhar_temple'): V3 => { const s = STEPPED[kind]!; return [0, s.high + (kind === 'vhar_temple' ? 4.5 : 1.8), s.back - s.crown[1] * 0.24]; };
