import { mulberry32, type Rng } from '@frontier/shared';
import { block, card, join, loft, rock, tube, xf, type Paint, type Poly, type V3 } from '../materials/geo/index.ts';
import type { Card } from '../materials/surfaces.ts';
import { skin, type Detail } from '../env/kit/carpentry.ts';
import { lash } from '../env/kit/host/parts.ts';
import { part, type Prop } from '../env/kit/prop.ts';

/**
 * What the Vhar have thrown up in weeks because we are here: whatever stood nearest, felled, dragged and dug in with the bark on, no two of a height, tied
 * with rope because nobody had nails. The earth is still wet, the cuts are still yellow, and what they worked with lies where it fell. Nothing is carved,
 * painted or hung up. The other set, which has always stood there, is oldKit.ts. Outside is +z.
 */
const TAU = Math.PI * 2;
/** Three kinds of tree, because there was no time to choose, each with a side the rain comes from (a trunk has seven sides, whatever else is joined to it); what the axe has laid open is nearly white beside them. */
const OAKEN: Paint = { c: (f) => (f.g % 7 === 2 ? '#6b5743' : f.g % 7 === 4 ? '#463a2e' : '#584839'), v: 0.03, top: 0.1, fade: [-0.1, 1.1, 0.72], surf: 'bark' }, REDDISH: Paint = { ...OAKEN, c: (f) => (f.g % 7 === 2 ? '#8a6246' : f.g % 7 === 5 ? '#614433' : '#76533c') }, PALE: Paint = { ...OAKEN, v: 0.07, c: (f) => (f.g % 7 === 2 ? '#6b6458' : f.g % 7 === 3 ? '#a59d8b' : '#918a7a') };
const CUT: Paint = { c: (f) => (f.g % 4 === 1 ? '#ccab78' : f.g % 5 === 2 ? '#e6d2a6' : '#d9bf91'), v: 0.05, top: 0.06, surf: 'plaster' }, SPLIT: Paint = { c: (f) => (f.g % 5 === 2 ? '#a98455' : f.g % 7 === 3 ? '#8a6a45' : '#b9935f'), v: 0.09, top: 0.1, surf: 'timber' };
const CORD: Paint = { c: '#b59c68', v: 0.12, surf: 'none' }, STEEL: Paint = { c: (f) => (f.g % 3 ? '#77746e' : '#56524e'), v: 0.06, top: 0.2, surf: 'metal' };
/** Dug this week: dark and red-brown, and on top of it what has begun to dry. */
export const EARTH: Paint = { c: (f) => (f.g % 5 === 2 ? '#46362a' : f.g % 7 === 3 ? '#6d5744' : f.ny > 0.93 && f.g % 3 ? '#74604b' : '#594537'), v: 0.14, top: 0.1, surf: 'earth' }, PIT: Paint = { c: (f) => (f.g % 3 ? '#33251a' : '#3d2d20'), v: 0.08, top: 0, surf: 'mud' };
export const WILTED: Paint = { c: (f) => (f.g % 6 < 2 ? '#6c6a38' : f.g % 6 < 4 ? '#7d7440' : '#565c33'), v: 0.12, top: 0.05, round: true };

/** What the trees have become, sorted by what it is painted with, so that a wall is a handful of parts and not a hundred. */
export interface Yard { oak: Poly[]; red: Poly[]; pale: Poly[]; cut: Poly[]; split: Poly[]; cord: Poly[]; steel: Poly[] }
export const yard = (): Yard => ({ oak: [], red: [], pale: [], cut: [], split: [], cord: [], steel: [] });
const PAINTS = { oak: OAKEN, red: REDDISH, pale: PALE, cut: CUT, split: SPLIT, cord: CORD, steel: STEEL } as const;
export const sold = (y: Yard): Prop => (Object.keys(PAINTS) as (keyof Yard)[]).flatMap((k) => (y[k].length ? [part(join(...y[k]), PAINTS[k])] : []));
const barkOf = (y: Yard, r: Rng): Poly[] => { const k = r(); return k < 0.55 ? y.oak : k < 0.86 ? y.red : y.pale; };
/** A round face of cut wood, looking up. */
const face = (y: number, w: number, n: number): Poly => { const p: number[] = [0, y, 0], f: number[] = [], g: number[] = []; for (let i = 0; i < n; i++) { const a = (i / n) * TAU, x = Math.sin(a) * w, z = Math.cos(a) * w; p.push(x, y, z); f.push(0, i + 1, ((i + 1) % n) + 1); g.push(0); } return { p, f, g }; };
interface Tree { /** Metres to the side its top is of its foot. */ lean?: readonly [number, number]; tip?: 'axe' | 'saw' | 'torn'; deep?: number; stubs?: number }
/** A trunk, stood on end: crooked, with the stumps of its branches on it. The axe goes round it three or four times, and not very evenly. */
export function trunk(y: Yard, r: Rng, d: Detail, at: V3, h: number, w: number, o: Tree = {}): void {
  const [lx, lz] = o.lean ?? [0, 0], bow = (r() - 0.5) * 0.2, bow2 = (r() - 0.5) * 0.14, deep = o.deep ?? 0.9, tip = o.tip ?? 'axe', e = tip === 'axe' ? 0.42 + r() * 0.3 : 0, n = d ? 5 : 7, bark = barkOf(y, r), mid = (t: number): [number, number] => [at[0] + lx * t + Math.sin(t * 3.1) * bow, at[2] + lz * t + Math.sin(t * 2.7) * bow2], put = (t: number, k: number) => { const [x, z] = mid(t); return { y: at[1] + h * t, r: w * k, x, z }; }, phase = r() * 3, up = 1 - e / h;
  const [fx, fz] = mid(0), [tx, tz] = mid(up);
  bark.push(loft([{ y: at[1] - deep, r: w * 1.1, x: fx, z: fz }, put(0.02, 1.08), ...(d ? [] : [put(0.3, 0.97 + r() * 0.08), put(0.62, 0.92 + r() * 0.08)]), put(up, 0.86)], { n, phase, capBot: false, capTop: false, straight: true }));
  if (tip === 'axe') y.cut.push(loft([{ y: at[1] + h * up - 0.03, r: w * 0.87, x: tx, z: tz }, { y: at[1] + h * up + e * 0.45, r: w * 0.6, x: tx + (r() - 0.5) * 0.07, z: tz + (r() - 0.5) * 0.05 }, { y: at[1] + h, r: 0.025, x: tx + (r() - 0.5) * 0.14, z: tz + (r() - 0.5) * 0.1 }], { n: d ? 3 : 4 + Math.floor(r() * 2), phase, cut: true, capBot: false }));
  else if (tip === 'saw') y.cut.push(xf(face(0, w * 0.87, d ? 5 : 9), { p: [tx, at[1] + h, tz], r: [(r() - 0.5) * 0.3, 0, (r() - 0.5) * 0.3] }));
  else y.cut.push(...(d ? [0] : [0, 1, 2]).map((i) => { const a = i * 2.1 + phase, q = w * 0.42; return loft([{ y: at[1] + h - 0.1, r: w * 0.55, x: tx + Math.sin(a) * q, z: tz + Math.cos(a) * q }, { y: at[1] + h + 0.18 + r() * 0.35, r: 0.02, x: tx + Math.sin(a) * q * 1.5, z: tz + Math.cos(a) * q * 1.5 }], { n: 4, cut: true, capBot: false }); }));
  if (!d) for (let i = 0; i < (o.stubs ?? 1); i++) { const t = 0.2 + r() * 0.62, [x, z] = mid(t), a = r() * TAU, l = 0.14 + r() * 0.2, s = 0.032 + r() * 0.022, X = Math.sin(a), Z = Math.cos(a), b: V3 = [x + X * (w * 0.92 + l), at[1] + h * t + l * 0.55, z + Z * (w * 0.92 + l)]; bark.push(tube([[x + X * w * 0.6, at[1] + h * t, z + Z * w * 0.6], b], [s * 1.25, s], 5)); }
}
/** A log that lies, or leans, from one place to another; both ends as the saw has left them. */
export function log(y: Yard, r: Rng, d: Detail, a: V3, b: V3, w: number, o: { stubs?: number; bend?: number } = {}): void {
  const u: V3 = [b[0] - a[0], b[1] - a[1], b[2] - a[2]], l = Math.hypot(...u), n = d ? 4 : 7, bend = (o.bend ?? 0.05) * (r() > 0.5 ? 1 : -1), pitch = Math.acos(Math.max(-1, Math.min(1, u[1] / l))), yaw = Math.atan2(u[0], u[2]), lie = (p: Poly): Poly => xf(p, { p: a, r: [pitch, yaw, 0] }), bark = barkOf(y, r);
  bark.push(lie(loft([{ y: 0, r: w * 1.05 }, ...(d ? [] : [{ y: l * 0.35, r: w * 0.98, x: bend }, { y: l * 0.7, r: w * 0.93, x: bend * 0.7 }]), { y: l, r: w * 0.85 }], { n, phase: r() * 3, capBot: false, capTop: false, straight: true })));
  y.cut.push(lie(join(face(l, w * 0.85, d ? 4 : 9), xf(face(0, w * 1.05, d ? 4 : 9), { r: [Math.PI, 0, 0] }))));
  if (!d) for (let i = 0; i < (o.stubs ?? 1); i++) { const t = 0.15 + r() * 0.7, q = r() * TAU, k = 0.12 + r() * 0.26; bark.push(lie(tube([[Math.sin(q) * w * 0.6, l * t, Math.cos(q) * w * 0.6], [Math.sin(q) * (w + k), l * t + k * 0.7, Math.cos(q) * (w + k)]], [0.045, 0.032], 5))); }
}
/** Earth thrown up in a long heap: its height across it by `rise`, from `z0` to `z1`, lumpy, and open at both ends for the next one; there it is lower, as heaps are that have been thrown up side by side. */
export function heap(r: Rng, d: Detail, x0: number, x1: number, z0: number, z1: number, rise: (t: number) => number, rough = 0.1): Poly {
  const m = d ? 3 : 14, n = d ? 4 : 8, at = Array.from({ length: (m + 1) * (n + 1) }, (_, k) => { const i = Math.floor(k / (n + 1)), j = k % (n + 1), edge = i === 0 || i === m || j === 0 || j === n ? 0 : 1, end = d ? 1 : [0.42, 0.8][Math.min(i, m - i)] ?? 1, h = rise(j / n); return [x0 + ((x1 - x0) * i) / m + (r() - 0.5) * 0.16 * edge, (h > 0 ? h * end : h) + (r() - 0.45) * rough * 2 * edge * (d ? 0.4 : 1), z1 + ((z0 - z1) * j) / n + (r() - 0.5) * 0.12 * edge] as V3; });
  return skin(m, n, (i, j) => at[i * (n + 1) + j]!, 22);
}
export const clods = (r: Rng, n: number, x: number, z0: number, z1: number, y = 0.02): Poly[] => Array.from({ length: n }, () => { const s = 0.045 + r() ** 2 * 0.13; return xf(rock(r, s, { detail: 0, cuts: 2 }), { p: [(r() * 2 - 1) * x, y + s * 0.4, z0 + r() * (z1 - z0)] }); });
/** Twigs with the leaves still on, going brown. */
export const boughs = (r: Rng, kind: Card, list: readonly (readonly [V3, up: V3, size: number])[]): Prop[number] => { const p = card(kind, ...first(r, list[0]!)); for (const q of list.slice(1)) card(kind, ...first(r, q), p); return part(p, WILTED); };
const first = (r: Rng, [at, up, s]: readonly [V3, V3, number]): [V3, V3, V3, number, number] => { const a = r() * TAU; return [at, up, [Math.sin(a), 0.25, Math.cos(a)], s, s * 1.05]; };
/** Tools stand where they were stuck. `at` is where the iron meets the ground. */
export function spade(y: Yard, at: V3, r: V3): void { const t = (p: Poly): Poly => xf(p, { p: at, r }); y.split.push(t(tube([[0, 0.12, 0], [0, 1.18, 0]], [0.026, 0.022], 5)), t(xf(block(0.26, 0.04, 0.045, { bev: 0 }), { p: [0, 1.19, 0] }))); y.steel.push(t(block(0.23, 0.34, 0.03, { y0: -0.14, tx: 1.1, bev: 0 }))); }
/** Its edge at `at`, its haft away from there. */
export function axe(y: Yard, at: V3, r: V3, s = 1): void { const t = (p: Poly): Poly => xf(p, { p: at, r, s }); y.steel.push(t(xf(block(0.045, 0.22, 0.2, { bev: 0, tz: 0.6, tx: 0.3 }), { r: [Math.PI, 0, 0], p: [0, 0.11, 0] }))); y.split.push(t(tube([[0, 0.17, -0.06], [0, 0.2, 0.4], [0, 0.14, 0.82]], [0.027, 0.024, 0.03], 5))); }
/** Yellow all over the ground, wherever somebody has swung an axe. */
export const chips = (r: Rng, n: number, x: number, z: number, at: V3 = [0, 0, 0]): Poly => join(...Array.from({ length: n }, () => { const s = 0.04 + r() * 0.07, a = r() * TAU, q = Math.sqrt(r()); return xf(block(s * 2, 0.018, s, { bev: 0 }), { p: [at[0] + Math.sin(a) * x * q, 0.035 + at[1], at[2] + Math.cos(a) * z * q], r: [(r() - 0.5) * 0.5, r() * TAU, (r() - 0.5) * 0.4] }); }));
const TIPS = ['axe', 'axe', 'saw', 'axe', 'torn', 'axe', 'saw'] as const;
/** Logs side by side from `x0` to `x1`: how many, how high they are here and there. */
function row(y: Yard, r: Rng, d: Detail, x0: number, x1: number, n: number, high: (i: number) => number, wide = 0.21): V3[] {
  const w = (x1 - x0) / n; return Array.from({ length: n }, (_, i): V3 => { const p: V3 = [x0 + (i + 0.5) * w + (r() - 0.5) * 0.07, 0, (r() - 0.5) * 0.2]; trunk(y, r, d, p, high(i) + r() * 0.85, wide * (0.78 + r() * 0.4), { lean: [(r() - 0.5) * 0.3, (r() - 0.5) * 0.28], tip: TIPS[Math.floor(r() * TIPS.length)]! }); return p; });
}

// ── What they build ─────────────────────────────────────────────────────────────
/** Five metres of trunks. 0 as it came, 1 a gap stuffed with brushwood, 2 boards off a wagon where the logs ran out. */
export function fieldPalisade(v: number, d: Detail): Prop {
  const r = mulberry32(v * 7 + 2901), y = yard(), out: Prop = [], gap = v === 1 ? 6 : v === 2 ? 3 : -1, n = d ? 6 : 12;
  row(y, r, d, -2.5, 2.5, n, (i) => (!d && (i === gap || i === gap + 1) ? 1.05 : 2.55 + 0.35 * Math.sin(i * 1.9 + v)));
  log(y, r, d, [-2.62, 1.86 + r() * 0.2, 0.3], [2.6, 1.95 + r() * 0.25, 0.27], 0.095, { stubs: 2, bend: 0.07 });
  out.push(part(heap(r, d, -2.55, 2.55, -0.95, 1.05, (t) => -0.12 + 0.62 * Math.sin(Math.min(1, t * 1.02) * Math.PI) ** 0.8), EARTH)); if (d) return [...sold(y), ...out];
  log(y, r, d, [-2.55, 1.2, -0.3], [2.6, 1.0, -0.33], 0.085, { stubs: 1, bend: 0.06 });
  for (const x of [-2.1, -1.0, 0.55, 1.75]) y.cord.push(xf(lash([0, 0, 0], 0.2), { s: [1, 1, 1.35], r: [0, 0, Math.PI / 2 + (r() - 0.5) * 0.5], p: [x + r() * 0.2, 1.97, 0.18] }));
  // What holds it up from behind: two that were too thin for anything else.
  for (const x of [-1.55, 1.4]) { log(y, r, d, [x, -0.2, -1.55], [x + 0.12, 1.65, -0.2], 0.075, { stubs: 1 }); y.cord.push(xf(lash([0, 0, 0], 0.13), { p: [x + 0.1, 1.3, -0.42], r: [0.6, 0, 0.7] })); }
  if (v === 1) { for (let i = 0; i < 4; i++) log(y, r, d, [-0.55 + i * 0.32, 0.4, 0.35 - i * 0.1], [0.95 - i * 0.35, 1.7 + r() * 0.8, 0.1 + r() * 0.2], 0.04, { stubs: 2 }); out.push(boughs(r, 'broadleaf', Array.from({ length: 9 }, () => [[(r() - 0.5) * 1.1 + 0.3, 0.75 + r() * 1.1, 0.15 + r() * 0.25], [r() - 0.5, 0.8, 0.35], 0.75 + r() * 0.35] as const))); }
  if (v === 2) y.split.push(...[1.25, 1.62, 2.04, 2.4].map((h, i) => xf(block(1.5 + r() * 0.45, 0.27, 0.05, { bev: 0.01 }), { p: [-0.98 + (r() - 0.5) * 0.25, h, 0.22 + (i % 2) * 0.05], r: [0, 0, (r() - 0.5) * 0.2] })));
  out.push(part(join(...clods(r, 11, 2.4, 0.75, 1.5)), EARTH)); y.cut.push(chips(r, 9, 1.8, 0.35, [v - 1, 0, 1.35])); if (v !== 2) spade(y, [v ? -1.7 : 1.9, 0.32, 0.86], [-0.32, 0.5, 0.12]);
  return [...sold(y), ...out];
}
/** The end of it, as of last night: a trench with nothing in it, a log half up, and the next ones beside it. */
export function fieldHalfPalisade(v: number, d: Detail): Prop {
  const r = mulberry32(v * 11 + 3301), y = yard(), out: Prop = [], s = v ? -1 : 1, X = (x: number): number => x * s;
  row(y, r, d, ...((v ? [0.7, 2.5] : [-2.5, -0.7]) as [number, number]), d ? 2 : 4, (i) => 2.7 - (v ? 3 - i : i) * 0.22);
  trunk(y, r, d, [X(-0.35), 0, 0.02], 1.5, 0.2, { tip: 'torn', lean: [0.1 * s, 0] }); log(y, r, d, [X(0.55), -0.15, 0.05], [X(2.05), 2.15, -0.5], 0.19, { stubs: 2 });
  out.push(part(heap(r, d, -2.55, 2.55, -1.35, -0.32, (t) => -0.1 + 0.72 * Math.sin(t * Math.PI) ** 0.9, 0.12), EARTH), part(heap(r, d, -2.55, 2.55, 0.3, 1.0, (t) => -0.1 + 0.36 * Math.sin(t * Math.PI)), EARTH), part(xf(block(5.1, 0.12, 0.8, { bev: 0 }), { p: [0, 0.0, 0] }), PIT));
  log(y, r, d, [X(-1.6), 0.17, 1.55], [X(2.2), 0.17, 1.28], 0.19, { stubs: 2 }); log(y, r, d, [X(-0.9), 0.15, 1.95], [X(2.5), 0.16, 1.78], 0.17, { stubs: 1 }); if (d) return [...sold(y), ...out];
  // The fork that holds what they had no more strength for, and the rope they were pulling it up with.
  log(y, r, d, [X(1.62), 0, 0.42], [X(1.5), 1.35, -0.18], 0.06, { stubs: 1 }); log(y, r, d, [X(1.75), 0, -1.1], [X(1.55), 1.5, -0.3], 0.06);
  y.cord.push(xf(lash([0, 0, 0], 0.22), { p: [X(1.72), 1.65, -0.38], r: [0, 0, -0.6 * s] }), tube([[X(1.72), 1.6, -0.35], [X(1.2), 0.75, -0.75], [X(0.6), 0.5, -0.9], [X(0.1), 0.62, -0.85], [X(-0.2), 0.45, -1.2]], [0.024], 4));
  y.oak.push(xf(loft([{ y: -0.17, r: 0.15 }, { y: 0.17, r: 0.16 }], { n: 8 }), { p: [X(0.1), 0.2, 1.15], r: [1.5, 0.5, 0] })); y.split.push(tube([[X(0.1), 0.2, 1.15], [X(0.75), 0.06, 1.05]], [0.028, 0.026], 5));
  spade(y, [X(1.0), 0.5, -0.85], [0.28, 0.3, -0.18]); axe(y, [X(0.5), 0.3, 1.35], [0.2, 1.1 * s, 0]); y.cut.push(chips(r, 16, 1.5, 0.5, [X(0.4), 0, 1.5])); out.push(part(join(...clods(r, 14, 2.4, 0.4, 1.2)), EARTH));
  out.push(boughs(r, 'twigs', [[[X(2.45), 0.1, 1.3], [0.6 * s, 0.5, 0.4], 0.9], [[X(2.5), 0.1, 1.9], [0.5 * s, 0.6, -0.2], 0.8], [[X(2.3), 0.05, 1.7], [0.2, 0.7, 0.6], 0.7]])); return [...sold(y), ...out];
}
/** Four trunks with two more tied across, and two leaves of split wood that drag on the ground. It stands open. */
export function fieldGate(_v: number, d: Detail): Prop {
  const r = mulberry32(3511), y = yard(), out: Prop = [];
  for (const s of [-1, 1]) { trunk(y, r, d, [s * 3.0, 0, 0.12], 4.9 + (s > 0 ? 0.5 : 0), 0.27, { lean: [s * 0.12, 0.05], tip: s > 0 ? 'torn' : 'axe', stubs: 3 }); trunk(y, r, d, [s * 3.55, 0, -0.1], 3.5 + r() * 0.5, 0.21, { lean: [0.1, 0], tip: 'axe' }); trunk(y, r, d, [s * 3.98, 0, 0.08], 3.0 + r() * 0.5, 0.2, { lean: [-0.08 * s, 0.1], tip: s > 0 ? 'axe' : 'saw' });
    out.push(part(xf(heap(r, d, -0.9, 0.9, -0.95, 1.0, (t) => -0.12 + 0.55 * Math.sin(t * Math.PI) ** 0.8), { p: [s * 3.6, 0, 0] }), EARTH)); log(y, r, d, [s * 3.3, -0.2, -1.7], [s * 3.1, 2.7, -0.1], 0.09, { stubs: 1 }); }
  log(y, r, d, [-3.75, 4.02, 0.42], [3.95, 4.3, 0.46], 0.17, { stubs: 4, bend: 0.12 }); log(y, r, d, [-3.45, 3.62, -0.2], [3.5, 3.72, -0.22], 0.12, { stubs: 2, bend: 0.1 });
  // The leaves: poles side by side, one slanting over them, all of it tied.
  for (const s of [-1, 1]) { const leaf = yard(), n = d ? 3 : 7; for (let i = 0; i < n; i++) trunk(leaf, r, d, [0.18 + (i * 2.05) / (n - 1), 0.12, 0], 2.25 + r() * 0.75, d ? 0.2 : 0.125 + r() * 0.03, { deep: 0.02, tip: i % 3 === 1 ? 'saw' : 'axe', stubs: i % 2 }); for (const h of [0.65, 1.85]) log(leaf, r, d, [0, h, 0.17], [2.35, h + 0.06, 0.17], 0.07, { stubs: 0 }); if (!d) { log(leaf, r, d, [0.1, 0.5, 0.29], [2.2, 2.0, 0.29], 0.06, { stubs: 0 }); for (const h of [0.65, 1.88]) for (const x of [0.2, 1.2, 2.2]) leaf.cord.push(xf(lash([0, 0, 0], 0.13), { p: [x, h, 0.08], r: [0, 0, Math.PI / 2 + 0.4], s: [1, 1, 1.4] })); }
    for (const k of Object.keys(leaf) as (keyof Yard)[]) if (leaf[k].length) y[k].push(...leaf[k].map((p) => xf(xf(p, { s: [s, 1, 1] }), { p: [s * 2.72, 0, 0.42], r: [0, -s * (s > 0 ? 0.62 : 0.95), s * 0.03] }))); }
  if (d) return [...sold(y), ...out];
  for (const s of [-1, 1]) y.cord.push(xf(lash([0, 0, 0], 0.36), { p: [s * 3.08, 4.12, 0.3], r: [0, 0, 0.7 * s] }), xf(lash([0, 0, 0], 0.36), { p: [s * 3.08, 4.12, 0.3], r: [0, 0, -0.7 * s] }), tube([[s * 3.1, 4.0, 0.5], [s * 3.0, 3.5, 0.56], [s * 3.06, 3.1, 0.5]], [0.022], 4));
  out.push(part(join(...[-3.6, 3.6].flatMap((x) => clods(r, 4, 0.8, 0.9, 1.5).map((p) => xf(p, { p: [x, 0, 0] })))), EARTH)); y.cut.push(chips(r, 10, 0.7, 0.5, [3.5, 0, 1.2]), chips(r, 8, 0.6, 0.4, [-3.6, 0, 1.3])); return [...sold(y), ...out];
}
/** Somebody sits up there and looks out for us: four trunks that were too long, a floor of split logs, boughs against the rain. */
export function fieldLookout(v: number, d: Detail): Prop {
  const r = mulberry32(v * 5 + 3701), y = yard(), out: Prop = [], H = 4.5, c = (sx: number, sz: number, t: number): V3 => [sx * (1.5 - 0.42 * t), H * t, sz * (1.5 - 0.42 * t)];
  for (const [i, [sx, sz]] of ([[-1, -1], [1, -1], [1, 1], [-1, 1]] as const).entries()) trunk(y, r, d, [sx * 1.5, 0, sz * 1.5], H + [2.4, 2.1, 1.5, 2.7][(i + v) % 4]!, 0.18, { lean: [-sx * 0.62, -sz * 0.62], tip: TIPS[(i * 3 + v) % 7]!, stubs: 3 });
  for (const z of [-1.02, 1.02]) log(y, r, d, [-1.75, H - 0.22, z], [1.8, H - 0.14, z * 1.05], 0.12, { stubs: 0 });
  const m = d ? 3 : 9; for (let i = 0; i < m; i++) { const x = -1.42 + (2.84 * i) / (m - 1), w = d ? 0.4 : 0.165, L = 1.5 + r() * 0.35; y.split.push(xf(loft([{ y: -L, rx: w, rz: 0.1 }, { y: L, rx: w * 0.92, rz: 0.09 }], { n: d ? 4 : 5, phase: 0, cut: true }), { r: [Math.PI / 2, (r() - 0.5) * 0.06, 0], p: [x, H + 0.02, (r() - 0.5) * 0.12] })); }
  // A rail of poles, and on two sides whatever stops an arrow.
  for (const [a, b] of [[[-1.45, 1.38], [1.5, 1.42]], [[1.42, 1.5], [1.38, -1.45]], [[-1.4, -1.5], [-1.42, 1.5]]] as const) log(y, r, d, [a[0], H + 1.0, a[1]], [b[0], H + 1.08, b[1]], 0.065, { stubs: 1 });
  for (let i = 0; i < (d ? 2 : 7); i++) trunk(y, r, d, [-1.2 + (i * 2.4) / (d ? 1 : 6), H + 0.05, 1.5], 1.0 + r() * 0.45, d ? 0.2 : 0.1, { deep: 0.35, tip: 'axe', stubs: 0 });
  log(y, r, d, [-1.2, H + 2.0, 1.02], [1.35, H + 1.5, 1.05], 0.07, { stubs: 1 }); log(y, r, d, [-1.2, H + 2.3, -0.9], [1.35, H + 2.05, -0.95], 0.07, { stubs: 1 });
  if (d) { out.push(part(xf(block(2.7, 0.14, 2.6, { bev: 0 }), { p: [0, H + 2.05, 0], r: [0.12, 0, -0.14] }), { c: '#5b5a34', v: 0.1, surf: 'leaf' })); return [...sold(y), ...out]; }
  for (let i = 0; i < 6; i++) log(y, r, d, [-1.1 + i * 0.45, H + 2.38 - i * 0.05, -1.35], [-1.15 + i * 0.47, H + 2.0 - i * 0.1, 1.5], 0.045, { stubs: 1 });
  out.push(boughs(r, 'bough', Array.from({ length: 26 }, (_, i) => { const x = -1.25 + (i % 7) * 0.4, z = -1.15 + Math.floor(i / 7) * 0.72; return [[x, H + 2.42 - (x + 1.25) * 0.13 - (z + 1.1) * 0.13, z], [(r() - 0.5) * 0.7, 0.16 + r() * 0.12, 1], 0.95 + r() * 0.3] as const; })));
  for (let k = 0; k < 4; k++) { const a = (k * TAU) / 4, t = (p: V3): V3 => [p[0] * Math.cos(a) + p[2] * Math.sin(a), p[1], p[2] * Math.cos(a) - p[0] * Math.sin(a)]; if (k !== 2) log(y, r, d, t(c(-1, 1, 0.12 + (k % 2) * 0.08)), t(c(1, 1, 0.72)), 0.07, { stubs: 1 }); if (k % 2) log(y, r, d, t(c(1, 1, 0.1)), t(c(-1, 1, 0.66)), 0.06); for (const x of [-1, 1]) { const p = t(c(x, 1, 0.955)); y.cord.push(xf(lash([0, 0, 0], 0.24), { p, r: [0, 0, 0.5 * x] })); } }
  for (const x of [-0.26, 0.28]) log(y, r, d, [x, -0.2, -2.15], [x * 0.85, H + 0.75, -1.4], 0.05, { stubs: 0, bend: 0.02 }); for (let i = 0; i < 10; i++) { const t = (i + 0.7) / 11.4; y.split.push(xf(tube([[-0.38, 0, 0], [0.4, 0.03, 0]], [0.032, 0.028], 5), { p: [0, (H + 0.75) * t - 0.1, -2.21 + 0.75 * t], r: [0, 0, (r() - 0.5) * 0.12] })); }
  out.push(part(join(...[[-1.5, -1.5], [1.5, -1.5], [1.5, 1.5], [-1.5, 1.5]].map(([x, z]) => xf(heap(r, d, -0.6, 0.6, -0.55, 0.55, (t) => -0.1 + 0.34 * Math.sin(t * Math.PI), 0.06), { p: [x!, 0, z!], r: [0, r() * 3, 0] })), ...clods(r, 7, 1.6, 1.4, 2.1)), EARTH)); y.cut.push(chips(r, 12, 1.5, 1.4)); return [...sold(y), ...out];
}
/** Before a wall: a trench, what came out of it, and stakes in both, cut to a point where they stand. */
export function fieldStakes(v: number, d: Detail): Prop {
  const r = mulberry32(v * 3 + 3907), y = yard(), out: Prop = [], n = d ? 5 : 10;
  out.push(part(heap(r, d, -2.62, 2.62, -1.05, 0.95, (t) => -0.12 + 0.98 * Math.sin(Math.min(1, t * 0.98 + 0.02) * Math.PI) ** 1.25, 0.12), EARTH), part(xf(block(5.24, 0.3, 1.25, { bev: 0 }), { p: [0, 0.02, 1.5] }), PIT), part(heap(r, d, -2.62, 2.62, 2.0, 2.65, (t) => -0.1 + 0.34 * Math.sin(t * Math.PI), 0.07), EARTH));
  for (let i = 0; i < n; i++) { const far = i % 3 === 2, x = -2.4 + ((i + 0.5) * 4.8) / n, k = 1.5 + r() * 0.8, a: V3 = [x, far ? -0.1 : 0.25, far ? 1.35 : 0.2], b: V3 = [x + (r() - 0.5) * 0.5, a[1] + k * (0.62 + r() * 0.16), a[2] + k * 0.72]; stake(y, r, d, a, b, 0.075 + r() * 0.035); }
  if (d) return [...sold(y), ...out]; out.push(part(join(...clods(r, 13, 2.5, 0.8, 2.8)), EARTH)); y.cut.push(chips(r, 9, 1.6, 0.35, [0, 0, 2.7]));
  if (v) spade(y, [-1.5, 0.72, -0.25], [0.25, 0.4, 0.2]); else { log(y, r, d, [0.7, 0.62, -0.85], [2.3, 0.6, -0.72], 0.08); log(y, r, d, [0.9, 0.2, -1.2], [2.4, 0.22, -1.05], 0.075); } return [...sold(y), ...out];
}
/** A pole with a point, from where it stands to where it hurts. */
export function stake(y: Yard, r: Rng, d: Detail, a: V3, b: V3, w: number): void {
  const m = 0.76, c: V3 = [a[0] + (b[0] - a[0]) * m, a[1] + (b[1] - a[1]) * m, a[2] + (b[2] - a[2]) * m]; barkOf(y, r).push(tube([[a[0] - (b[0] - a[0]) * 0.3, a[1] - (b[1] - a[1]) * 0.3, a[2] - (b[2] - a[2]) * 0.3], c], [w * 1.1, w * 0.95], 5)); y.cut.push(tube([c, b], [w * 0.96, 0.012], d ? 3 : 5));
}
/** Across a road, against wagons and whoever rides: two trunks with their branches on, stakes tied through them, a cart on its side. */
export function fieldBarricade(v: number, d: Detail): Prop {
  const r = mulberry32(v * 9 + 4111), y = yard(), out: Prop = [], s = v ? -1 : 1, X = (x: number): number => x * s;
  log(y, r, d, [X(-2.95), 0.24, 0.35], [X(1.9), 0.3, 0.2], 0.27, { stubs: 5, bend: 0.12 }); log(y, r, d, [X(-2.6), 0.62, -0.15], [X(2.75), 0.78, -0.3], 0.2, { stubs: 5, bend: 0.14 });
  for (const [i, x] of (d ? [-2.0, 0.2] : [-2.45, -1.7, -0.95, -0.2, 0.5]).entries()) { const k = i % 2 ? 1 : -1, h = 1.35 + r() * 0.4; stake(y, r, d, [X(x), 0.1, -0.75], [X(x + 0.15 * k), h, 0.95 + r() * 0.25], 0.08); stake(y, r, d, [X(x + 0.18), 0.1, 0.65], [X(x + 0.1), h * 0.95, -0.85], 0.075); if (!d) y.cord.push(xf(lash([0, 0, 0], 0.16), { p: [X(x + 0.1), 0.8, 0.0], r: [0.4 * k, 0, 1.2] })); }
  // The cart, tipped over: its boards to the enemy, one wheel in the air.
  const tip = (p: Poly): Poly => xf(p, { r: [-1.18, 0.16 * s, 0], p: [X(1.95), 0.62, -0.05] });
  y.split.push(tip(join(...(d ? [block(1.9, 0.1, 1.45, { bev: 0 })] : [0, 1, 2, 3, 4].map((i) => xf(block(1.95, 0.06, 0.27, { bev: 0.008 }), { p: [0, 0, -0.58 + i * 0.29] }))), ...[-0.72, 0.72].map((z) => xf(block(2.0, 0.34, 0.06, { bev: 0 }), { p: [0, 0.17, z] })), xf(block(0.1, 0.12, 1.9, { bev: 0 }), { p: [0, -0.12, 0] })))); wheel(y, d, tip, [0, -0.12, 0.98], 0.6); wheel(y, d, tip, [0, -0.12, -0.98], 0.6);
  if (d) return [...sold(y), ...out];
  for (const z of [-0.5, 0.5]) y.split.push(tip(tube([[0.9, 0, z], [2.4 - (z > 0 ? 0.9 : 0), 0.02, z * 0.95]], [0.05, 0.04], 5)));
  y.cord.push(tube([[X(1.1), 0.95, 0.45], [X(0.6), 0.5, 0.75], [X(0.15), 0.42, 0.66], [X(-0.3), 0.55, 0.42]], [0.025], 4));
  out.push(boughs(r, 'broadleaf', [[[X(-2.8), 0.35, 0.3], [-0.8 * s, 0.6, 0.3], 1.1], [[X(-2.6), 0.6, -0.2], [-0.7 * s, 0.7, -0.2], 1.05], [[X(-1.4), 0.5, 0.5], [0.1, 0.7, 0.6], 0.85], [[X(-0.4), 0.7, -0.35], [0.2, 0.8, -0.5], 0.85], [[X(0.7), 0.4, 0.5], [0.3, 0.6, 0.7], 0.8], [[X(-2.2), 0.4, 0.55], [-0.4, 0.5, 0.7], 0.9]]));
  out.push(part(join(heap(r, d, -2.7, 2.7, -0.9, 0.6, (t) => -0.12 + 0.3 * Math.sin(t * Math.PI), 0.07), ...clods(r, 9, 2.7, 0.7, 1.4)), EARTH)); return [...sold(y), ...out];
}
/** A rim in one piece, six spokes, a nave. Its middle at `p`, its axle along z. */
export function wheel(y: Yard, d: Detail, to: (p: Poly) => Poly, p: V3, r: number): void {
  const n = d ? 7 : 14; y.oak.push(to(join(tube(Array.from({ length: n + 1 }, (_, i): V3 => [p[0] + Math.sin((i / n) * TAU) * r, p[1] + Math.cos((i / n) * TAU) * r, p[2]]), [0.055], 4), ...Array.from({ length: d ? 2 : 3 }, (_, i) => xf(block(0.07, r * 1.96, 0.05, { bev: 0 }), { p, r: [0, 0, (i * Math.PI) / (d ? 2 : 3)] })), xf(loft([{ y: -0.1, r: 0.1 }, { y: 0.1, r: 0.1 }], { n: d ? 5 : 8 }), { p, r: [Math.PI / 2, 0, 0] }))));
}
/** Two wheels, its shafts on the ground, the last load still on it. */
export function fieldCart(v: number, d: Detail): Prop {
  const r = mulberry32(v * 13 + 4337), y = yard(), out: Prop = [], tilt = 0.24, to = (p: Poly): Poly => xf(p, { r: [tilt, 0, 0], p: [0, 0.72, -0.25] });
  y.split.push(to(join(...(d ? [block(1.2, 0.1, 2.3, { bev: 0 })] : [0, 1, 2, 3].map((i) => xf(block(0.29, 0.06, 2.35 + (i % 2) * 0.08, { bev: 0.008 }), { p: [-0.45 + i * 0.3, 0.06, 0] }))), ...[-0.63, 0.63].map((x) => xf(block(0.06, 0.32, 2.3, { bev: 0 }), { p: [x, 0.22, 0] })), xf(block(1.6, 0.13, 0.14, { bev: 0 }), { p: [0, -0.04, 0] }), ...[-0.5, 0.5].map((x) => tube([[x, -0.02, 1.0], [x * 0.92, -0.06, 2.35]], [0.055, 0.04], d ? 4 : 6)))));
  const side = (p: Poly): Poly => xf(p, { r: [0, Math.PI / 2, 0] }); for (const x of [-0.86, 0.86]) wheel(y, d, (p) => xf(side(p), { p: [0, 0, -0.25] }), [0, 0.62, x], 0.62);
  if (v === 0) { const load = yard(); for (const [x, h, w] of [[-0.36, 0.26, 0.16], [0.02, 0.25, 0.15], [0.38, 0.27, 0.17], [-0.16, 0.53, 0.15], [0.22, 0.54, 0.14]] as const) log(load, r, d, [x, h, -1.45 - r() * 0.3], [x + 0.03, h, 1.0 + r() * 0.3], w, { stubs: 1 }); for (const k of Object.keys(load) as (keyof Yard)[]) y[k].push(...load[k].map(to)); if (!d) y.cord.push(to(tube([[-0.66, 0.35, -0.3], [-0.5, 0.68, -0.32], [0.05, 0.75, -0.28], [0.5, 0.66, -0.3], [0.66, 0.35, -0.3]], [0.025], 4))); }
  else out.push(part(to(xf(heap(r, d, -1.15, 1.1, -0.58, 0.58, (t) => 0.12 + 0.42 * Math.sin(t * Math.PI) ** 0.6, 0.06), { r: [0, Math.PI / 2, 0] })), EARTH));
  if (d) return [...sold(y), ...out];
  spade(y, [1.02, 0.12, 0.45], [-0.08, 0.3, 0.2]); if (v) spade(y, [0.2, 1.05, -0.45], [0.3, 0.2, 0.25]); else { axe(y, [-0.75, 0.08, 1.35], [0.1, 2.2, 1.45]); } log(y, r, d, [-1.3, 0.1, 1.0], [-1.0, 0.1, 1.75], 0.12, { stubs: 0 });
  y.cord.push(...[0, 0.05, 0.1].map((h) => xf(tube(Array.from({ length: 10 }, (_, i): V3 => [Math.sin((i / 9) * TAU) * (0.24 - h * 0.4), 0.04 + h, Math.cos((i / 9) * TAU) * (0.22 - h * 0.3)]), [0.028], 4), { p: [0.45, 0, 1.75] }))); y.cut.push(chips(r, 10, 1.2, 1.0, [0, 0, 1.0])); return [...sold(y), ...out];
}
/** What the wall was a month ago: stumps, what was cut off, the axe in the last of them. */
export function fieldStumps(v: number, d: Detail): Prop {
  const r = mulberry32(v * 17 + 4591), y = yard(), out: Prop = [];
  const stump = (x: number, z: number, w: number, h: number): void => { const bark = barkOf(y, r), n = d ? 6 : 11; bark.push(xf(loft([{ y: -0.4, r: w * 1.5 }, { y: 0.02, r: w * 1.42 }, { y: h * 0.4, r: w * 1.08 }, { y: h, r: w }], { n, capBot: false, capTop: false, phase: r(), straight: true }), { p: [x, 0, z] })); y.cut.push(xf(face(h - 0.01, w * 0.95, d ? 6 : 13), { p: [x, 0, z], r: [0, r() * 6, 0] }));
    if (d) return; for (let i = 0; i < 4; i++) { const a = i * 1.57 + r() * 0.8, q = w * (1.9 + r() * 0.7); bark.push(tube([[x + Math.sin(a) * w * 0.8, h * 0.42, z + Math.cos(a) * w * 0.8], [x + Math.sin(a) * w * 1.35, h * 0.14, z + Math.cos(a) * w * 1.35], [x + Math.sin(a) * q, -0.1, z + Math.cos(a) * q]], [w * 0.3, w * 0.24, 0.05], 5)); } /* The strip that tore instead of being cut. */ y.cut.push(xf(loft([{ y: h - 0.04, rx: w * 0.3, rz: 0.02 }, { y: h + 0.1 + r() * 0.08, rx: w * 0.12, rz: 0.008 }], { n: 4, cut: true }), { p: [x - w * 0.62, 0, z], r: [0, 1.2, 0] })); };
  stump(0, 0, [0.36, 0.3, 0.4][v]!, [0.52, 0.6, 0.42][v]!); if (v !== 1) stump(v ? -0.78 : 0.82, v ? 0.35 : -0.42, 0.17, 0.34); log(y, r, d, [-0.35, 0.12, 0.72], [v === 1 ? 0.55 : 0.32, 0.12, 0.86], 0.13, { stubs: 1 }); if (d) return sold(y);
  log(y, r, d, [0.55, 0.09, 0.35], [0.95, 0.1, 0.72], 0.1, { stubs: 0 }); if (v !== 2) log(y, r, d, [-0.85, 0.07, -0.35], [-0.6, 0.08, -0.8], 0.08, { stubs: 0 }); if (v !== 1) axe(y, [0.06, [0.52, 0, 0.42][v]!, 0.02], [0.34, 0.7, 0]);
  y.cut.push(chips(r, 22, 1.05, 1.05)); out.push(boughs(r, 'twigs', [[[-0.7, 0.03, 0.5], [-0.5, 0.55, 0.4], 0.62], [[0.6, 0.03, -0.75], [0.5, 0.5, -0.4], 0.55], [[-0.2, 0.03, -0.85], [-0.1, 0.5, -0.7], 0.6]])); return [...sold(y), ...out];
}
