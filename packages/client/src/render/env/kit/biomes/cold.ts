import { mulberry32 } from '@frontier/shared';
import type { Leaves } from '../trees.ts';
import { TAU, above, add, arc, card, crown, join, leaves, loft, mix, part, polar, pole, puff, roots, strip, tube, xf, type Paint, type Poly, type Prop, type V3 } from './shapes.ts';
import { bark, bones, wood } from './timber.ts';
import type { Level, WildEntry } from './types.ts';

/** Trees of the mountains and the north. */
const three = (build: WildEntry['build']): WildEntry => ({ variants: 3, build });
export const SNOW = '#e6edf4';

interface Fir {
  h: number; girth: number; /** Share of the height without boughs. */ from: number;
  /** Reach of the lowest boughs in metres, and of those at the top. */
  wide: number; tip: number; whorls: number;
  /** How far boughs sink at their ends, as a share of their length. */
  sag: number;
  leaf: Leaves; bark: Paint['c'];
  /** Share of the boughs that are missing. */
  bare: number;
  /** Boughs carry snow. */
  snow?: boolean;
  seed: number;
}
/** Conifers with boughs that bend: narrower, heavier or thinner than the firs of Briarvale. */
export function fir(o: Fir, l: Level): Prop {
  const r = mulberry32(o.seed), c = crown(), { h } = o, lean = (r() - 0.5) * 0.03 * h, at = (y: number): V3 => [lean * (y / h) ** 1.5, y, 0], y0 = h * o.from, round: V3 = [0, h * 0.25, 0], kind = o.snow ? 'snowfir' : 'conifer', snow = o.snow ? { bloom: SNOW } : {};
  if (l === 2) {
    for (let i = 0; i < 7; i++) { const t = i / 6, y = mix(y0, h * 0.86, t), q = mix(o.wide, o.tip, t) * 1.5, a = i * 2.2 + r(); for (const s of [0, Math.PI]) card(kind, [0, y + q * 0.2, 0], [Math.sin(a + s), -o.sag, Math.cos(a + s)], [Math.sin(a + s) * o.sag, 1, Math.cos(a + s) * o.sag], q * 1.7, q, o.snow ? c.bloom : i > 3 ? c.light : c.mid); }
    for (const a of [0.3, 1.9]) card(kind, [0, h * 0.55, 0], [0, 1, 0], polar(a, 1), h * 0.17, h * 0.46, o.snow ? c.bloom : c.mid);
    return [pole(h * 0.8, o.girth, o.bark), ...leaves(c, o.leaf, { round, ...snow })];
  }
  const N = l ? Math.ceil(o.whorls * 0.5) : o.whorls, twigs: Poly[] = [];
  for (let i = 0; i < N; i++) {
    const t = i / (N - 1), y = mix(y0, h * 0.95, t ** 0.94), R = mix(o.wide, o.tip, t ** 0.9), n = l ? 5 : Math.round(mix(8, 5, t));
    c.hearts.push(xf(loft([{ y: -R * 0.3, r: R * 0.42 }, { y: R * 0.75, r: R * 0.05 }], { n: l ? 5 : 7, capTop: false, capBot: false, phase: r() }), { p: at(y) }));
    for (let k = 0; k < n; k++) {
      const a = ((k + (r() - 0.5) * 0.7) / n) * TAU + i * 1.1, L = R * (0.75 + r() * 0.5), sag = o.sag * (0.7 + r() * 0.6), s = add(at(y + (r() - 0.5) * h * 0.012), [0, L * 0.18, 0]);
      if (r() < o.bare) { if (!l) twigs.push(tube([s, add(s, polar(a, L * 0.6, -L * 0.12))], [0.04, 0.008], 3)); continue; }
      const into = o.snow ? c.bloom : r() < 0.25 ? c.dark : k % 2 ? c.light : c.mid;
      if (l) card(kind, s, [Math.sin(a), -sag * 1.1, Math.cos(a)], [Math.sin(a) * sag, 1, Math.cos(a) * sag], L * 1.25, L * 1.12, into);
      else strip(kind, arc(s, a, L * 1.12, 0.05, sag * 1.15, 2), L * 1.05, 0, into);
    }
  }
  for (const a of [0.3, 1.9]) card(kind, at(h * 0.89), [0, 1, 0], polar(a, 1), h * 0.026 + 0.3, h * 0.115, o.snow ? c.bloom : c.light);
  // Boughs the shade has killed, on the bare part of the stem.
  if (!l) for (let i = 0; i < 9; i++) { const y = h * (0.1 + (o.from - 0.1) * ((i + r()) / 9)), a = i * 2.4 + r(), k = o.girth * 0.7, L = 0.5 + r() * 0.9; twigs.push(tube([add(at(y), polar(a, k * 0.6)), add(at(y), polar(a, k + L * 0.6, -0.05 * L)), add(at(y), polar(a, k + L, -0.32 * L))], [0.06, 0.035, 0.007], 3)); }
  const stem = tube([[0, -0.4, 0], [0, 0.25, 0], at(1.4), at(h * 0.4), at(h * 0.75), at(h * 0.97)], [o.girth * 1.7, o.girth * 1.3, o.girth, o.girth * 0.7, o.girth * 0.35, 0.02], l ? 5 : 8);
  const out: Prop = [part(join(stem, ...twigs), { c: o.bark, v: 0.06, fade: [0, h * 0.2, 0.68], surf: 'bark' }), ...leaves(c, o.leaf, { round, sway: above(h * 0.15, 0.006), ...snow })];
  if (o.snow) {
    // What slid off the lowest boughs lies round the foot.
    const drift = loft([{ y: -0.2, r: 1.5 }, { y: 0.16, r: 1.1 }, { y: 0.42, r: 0.62 }, { y: 0.5, r: 0.3 }], { n: l ? 6 : 10, phase: r() });
    out.push(part(drift, { c: '#dfe8f0', v: 0.02, top: 0.04, surf: 'snow' }));
  }
  return out;
}

const SPRUCES: readonly Leaves[] = [['#1c2c2c', '#33504a', '#547468'], ['#1e2e26', '#38563f', '#648058'], ['#22302e', '#3a5450', '#64807a']];
/** Spruce: a spear. So narrow that a whole wood of them lets the light down in stripes. */
export const spruce = (v: number, l: Level): Prop => fir({ h: 30, girth: 0.42, from: 0.3, wide: 2.9, tip: 0.6, whorls: 17, sag: 0.62, leaf: SPRUCES[v]!, bark: bark('#4a3a32', '#5e4c40'), bare: v === 2 ? 0.16 : 0.05, seed: 4000 + v * 7 }, l);
/** Larch: the only one of them that sheds its needles, and it makes the most of it first. */
export function larch(v: number, l: Level): Prop {
  const r = mulberry32(4100 + v * 7), h = 25, c = crown(), leaf: Leaves = v === 1 ? ['#5a6428', '#93a03e', '#c4c85c'] : v === 2 ? ['#8a5418', '#c07e28', '#e2a83e'] : ['#8a681c', '#c99c32', '#edc852'], round: V3 = [0, 9, 0], bow = 0.5 - r(), at = (y: number): V3 => [Math.sin((y / h) * 2.6) * bow * 1.6, y, 0], twigs: Poly[] = [];
  if (l === 2) { for (let i = 0; i < 8; i++) { const t = i / 7, q = mix(4.6, 1.6, t), a = i * 2.4 + r(); card('needles', add(at(mix(8.4, 21, t)), [0, 0.6, 0]), [Math.sin(a), -0.1, Math.cos(a)], [(r() - 0.5) * 1.6, 1, (r() - 0.5) * 1.6], q * 1.5, q, i > 3 ? c.light : c.mid); } for (const a of [0.2, 1.8]) card('needles', at(13), [0, 1, 0], polar(a, 1), 3.4, 11, c.mid); return [pole(21, 0.4, '#6a4c3c'), ...leaves(c, leaf, { round })]; }
  const N = l ? 24 : 58;
  for (let i = 0; i < N; i++) {
    // No storeys: boughs all the way up, each with its own idea, thin at the end and turned up again.
    const t = i / (N - 1), y = mix(7.9, h * 0.95, t ** 0.92), a = i * 2.39996 + r() * 0.8, L = mix(4.4, 0.5, t ** 0.85) * (0.6 + r() * 0.55), s = at(y), dip = 0.16 + r() * 0.22, on = (u: number): V3 => add(s, polar(a, L * u, L * (-dip * 4 * u * (1 - u) + 0.06 * u)));
    if (r() < 0.1) { if (!l) twigs.push(tube([s, on(0.5)], [0.05, 0.01], 3)); continue; }
    if (!l) twigs.push(tube([s, on(0.5), on(1)], [0.06, 0.035, 0.006], 3));
    const n = l ? 1 : 1 + Math.round(3 * (1 - t));
    for (let k = 0; k < n; k++) { const u = l ? 0.1 : 0.1 + (0.6 * k) / n, b = a + (l ? 0 : (k % 2 ? 0.5 : -0.5) * (0.4 + r() * 0.8)), z = l ? L * 1.05 : mix(1.9, 1.0, t) * (0.75 + r() * 0.5); card('needles', on(u), [Math.sin(b), (r() - 0.6) * 0.7, Math.cos(b)], [(r() - 0.5) * 1.8, 1, (r() - 0.5) * 1.8], z * 0.9, z, r() < 0.2 ? c.dark : r() < 0.45 ? c.light : c.mid); }
  }
  for (const a of [0.3, 1.9]) card('needles', at(h * 0.9), [0, 1, 0], polar(a, 1), 0.9, 2.6, c.light);
  const stem = tube([[0, -0.4, 0], [0, 0.25, 0], at(1.4), at(h * 0.4), at(h * 0.75), at(h * 0.97)], [0.7, 0.54, 0.42, 0.3, 0.15, 0.02], l ? 5 : 8);
  return [part(join(stem, ...twigs), { c: bark('#6a4c3c', '#836252'), v: 0.06, fade: [0, 5, 0.68], surf: 'bark' }), ...leaves(c, leaf, { round, sway: above(5, 0.009), v: 0.1 })];
}
/** A fir that has had three weeks of snow. */
export const snowfir = (v: number, l: Level): Prop => fir({ h: 27, girth: 0.46, from: 0.38, wide: 4.1, tip: 0.7, whorls: 13, sag: 0.46, leaf: ['#1d2d30', '#34504e', '#4e6c66'], bark: bark('#4d4038', '#64564a'), bare: v === 2 ? 0.2 : 0.04, snow: true, seed: 4200 + v * 7 }, l);

/** Birch of the far north: three or four thin stems out of one root, and a handful of coppery leaves. */
export function tundrabirch(v: number, l: Level): Prop {
  const r = mulberry32(4300 + v * 11), c = crown(), stems: Poly[] = [], n = l === 2 ? 2 : 4, leaf: Leaves = v === 1 ? ['#6a4a1c', '#b8842e', '#e2b850'] : v === 2 ? ['#5a2a1c', '#a04a26', '#cc7a3a'] : ['#6e3a1c', '#b8622a', '#dc9444'], round: V3 = [0, 2.2, 0];
  for (let i = 0; i < n; i++) {
    const a = i * 1.7 + r() * 0.6 + v, H = 4.9 * (0.72 + r() * 0.28), d = 0.5 + r() * 0.75, p: V3[] = [polar(a, 0.1, -0.2), polar(a, 0.26, H * 0.28), polar(a + 0.3, d * 0.75, H * 0.62), polar(a + 0.2, d * 1.15, H)];
    stems.push(tube(p, [0.12, 0.085, 0.055, 0.01], l ? 3 : 6));
    if (!l) for (let k = 0; k < 4; k++) { const s = p[2]!, b = a + k * 1.6 + r(), L = 0.6 + r() * 0.5; stems.push(tube([s, add(s, polar(b, L * 0.6, L * 0.4)), add(s, polar(b, L, L * 0.95))], [0.028, 0.017, 0.004], 3)); }
    puff(c, r, add(p[3]!, [0, -0.2, 0]), [0.85, 0.65, 0.85], { card: 'twigs', n: l === 2 ? 3 : l ? 4 : 15, size: l ? 1.35 : 0.8, deep: 0.3 }); if (l !== 2) puff(c, r, add(p[2]!, [0, 0.6, 0]), [0.7, 0.4, 0.7], { card: 'twigs', n: l ? 2 : 8, size: l ? 1.1 : 0.72, deep: 0.3 });
  }
  return [part(join(...stems), { c: (f) => (f.g % 7 === 3 || f.y < 0.35 ? '#3f3834' : '#c9c2b2'), v: 0.05, surf: 'bark' }), ...leaves(c, leaf, { round, sway: above(0.6, 0.035), v: 0.16 })];
}

/** Pine of the high ridges: lightning has opened it from the top to the roots, and it goes on regardless. */
export function stormpine(v: number, l: Level): Prop {
  const seed = 4400 + v * 13, h = 19, o = { h, girth: 0.56, from: 0.4, top: v === 2 ? 0.7 : 0.86, limbs: 10, reach: 0.27, rise: [0.05, 0.55] as const, crook: 0.95, sub: 1, lean: [0.14, 0.03] as const, bare: 0.42, cone: 0.45, flare: 1.1, droop: 0.08 }, b = bones(o, seed), r = mulberry32(seed + 5), c = crown(), leaf: Leaves = ['#22302c', '#3c5444', '#667a5c'], round: V3 = [b.mid[0], b.mid[1] - 3, b.mid[2]];
  for (const t of b.tips) { if (t.dead ? !(l === 2 && t.t > 0.5 && !t.side) : l === 2 && t.side) continue; puff(c, r, add(t.at, [0, 0.2, 0]), [1.5, 0.42, 1.2], { card: 'needles', n: l === 2 ? 2 : l ? 3 : 13, size: l === 2 ? 3.4 : l ? 2.5 : 1.5, lay: 'flat', deep: 0.2 }); }
  if (l === 2) return [pole(h * o.top, 0.5, '#4a4440', h * 0.12), ...leaves(c, leaf, { round })];
  const top = b.trunk[b.trunk.length - 1]!, k = b.trunk[5]!, scar: Poly[] = [];
  // The split: pale heartwood in a strip down the weather side, and two horns where the top was.
  for (let i = 1; i < 7; i++) { const p = b.trunk[i]!, q = b.trunk[i + 1]!, w = 0.42; scar.push(strip3(p.p, p.r, q.p, q.r, 1.9 + v * 0.9, w)); }
  scar.push(tube([k.p, add(top.p, [-0.5, 1.1, 0.2]), add(top.p, [-0.75, 2.6, 0.1])], [k.r * 0.6, k.r * 0.34, 0.02], l ? 3 : 5));
  return [
    part(join(...wood(b, l)), { c: (f) => (f.g % 5 === 2 ? '#5d5650' : '#46403c'), v: 0.07, top: 0.12, fade: [0, 5, 0.7], surf: 'bark' }), part(join(...scar), { c: (f) => (f.y < 2 ? '#2c2624' : '#a18c70'), v: 0.08, surf: 'timber' }),
    ...(l ? [] : [part(join(...roots(r, 5, 0.6, 1.1, 0.2, 0.35)), { c: '#4a4440', v: 0.06, surf: 'bark' })]), ...leaves(c, leaf, { round, sway: above(6, 0.012) }),
  ];
}
/** A strip lying on a trunk between two of its heights, seen from outside. */
function strip3(p: V3, pr: number, q: V3, qr: number, a: number, w: number): Poly {
  const at = (c: V3, k: number, b: number): V3 => add(c, polar(b, k * 1.03)), m = [at(p, pr, a - w), at(p, pr * 1.05, a), at(p, pr, a + w), at(q, qr, a - w), at(q, qr * 1.05, a), at(q, qr, a + w)];
  return { p: m.flat(), f: [0, 1, 4, 0, 4, 3, 1, 2, 5, 1, 5, 4], g: [0, 0, 1, 1] };
}
export const COLD: Readonly<Record<'spruce' | 'larch' | 'snowfir' | 'tundrabirch' | 'stormpine', WildEntry>> = { spruce: three(spruce), larch: three(larch), snowfir: three(snowfir), tundrabirch: three(tundrabirch), stormpine: three(stormpine) };
