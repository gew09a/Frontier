import type { Rng } from '@frontier/shared';
import { card, join, loft, rock, tube, xf, type Paint, type Poly, type V3 } from '../../../materials/geo/index.ts';
import { CARDS, type Card } from '../../../materials/surfaces.ts';
import { byGrown, GROWS } from '../../../materials/way.ts';
import { part, type Prop } from '../prop.ts';
import type { Leaves } from '../trees.ts';

/** What the models of the continent are put together from. */
export const TAU = Math.PI * 2;
export const cards = (): Poly => ({ p: [], f: [], g: [], uv: [], crease: 0 });
export const add = (a: V3, b: V3, k = 1): V3 => [a[0] + b[0] * k, a[1] + b[1] * k, a[2] + b[2] * k];
export const mix = (a: number, b: number, t: number): number => a + (b - a) * t;
export const mixV = (a: V3, b: V3, t: number): V3 => [mix(a[0], b[0], t), mix(a[1], b[1], t), mix(a[2], b[2], t)];
export const polar = (a: number, d: number, y = 0): V3 => [Math.sin(a) * d, y, Math.cos(a) * d];
export const smooth = (a: number, b: number, v: number): number => { const t = Math.max(0, Math.min(1, (v - a) / (b - a))); return t * t * (3 - 2 * t); };
const cross = (a: V3, b: V3): V3 => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
export const unit = (a: V3): V3 => { const l = Math.hypot(...a) || 1; return [a[0] / l, a[1] / l, a[2] / l]; };

/** Somewhere along a line of points, t 0..1. */
export function along(path: readonly V3[], t: number): V3 {
  const q = Math.max(0, Math.min(path.length - 1.0001, t * (path.length - 1))), i = Math.floor(q);
  return mixV(path[i]!, path[i + 1]!, q - i);
}

/**
 * A card bent along a line: fronds, hanging leaves, boughs under snow. `keel` folds it along the middle
 * (its edges stand higher than its rib by that share of the width), which is what gives a frond body.
 */
export function strip(kind: Card, path: readonly V3[], width: number, keel = 0, into: Poly = cards(), taper = 1): Poly {
  const cell = CARDS.indexOf(kind), m = path.length, across = keel ? 3 : 2;
  let g = into.g.length ? into.g[into.g.length - 1]! + 1 : 0;
  for (const back of [false, true]) {
    const b = into.p.length / 3;
    path.forEach((c, i) => {
      const dir = unit(add(path[Math.min(m - 1, i + 1)]!, path[Math.max(0, i - 1)]!, -1)), flat = Math.hypot(dir[0], dir[2]);
      // Sideways is level; a leaf that hangs straight down keeps the side it set out with.
      const first = add(path[m - 1]!, path[0]!, -1), side: V3 = flat > 0.15 ? unit([dir[2], 0, -dir[0]]) : unit([first[2] || 1, 0, -first[0]]), up = cross(dir, side), t = i / (m - 1), w = width * (1 - (1 - taper) * t);
      for (let k = 0; k < across; k++) { const u = k / (across - 1), s = (u - 0.5) * w, q = add(add(c, side, s), up, Math.abs(u - 0.5) * 2 * keel * w * 0.5); into.p.push(q[0], q[1], q[2]); into.uv!.push(u, 1 - t, cell); }
    });
    for (let i = 0; i + 1 < m; i++) for (let k = 0; k + 1 < across; k++) {
      const a = b + i * across + k, c = a + 1, d = a + across, e = d + 1;
      if (back) into.f.push(a, d, c, c, d, e); else into.f.push(a, c, d, c, e, d);
      into.g.push(g, g); g++;
    }
  }
  return into;
}
/** The line of a frond: out and up, over, and down. */
export function arc(at: V3, a: number, l: number, rise: number, droop: number, n: number): V3[] {
  const out: V3[] = [];
  for (let i = 0; i <= n; i++) { const t = i / n, o = l * (t - 0.12 * droop * t * t); out.push([at[0] + Math.sin(a) * o, at[1] + l * (rise * t - droop * t * t), at[2] + Math.cos(a) * o]); }
  return out;
}

/** One height of a trunk that is not round: `k` how far its ridges stand out there. */
export interface Girth { p: V3; r: number; k?: number }
/** Ridges round a trunk: angles of the corners, and how much of a ridge each of them is, -0.3 (a furrow) .. 1. */
export interface Ridges { a: number[]; k: number[] }
export function ridges(r: Rng, n: number, sharp = 0.2): Ridges {
  const out: Ridges = { a: [], k: [] }, turn = r() * TAU;
  for (let i = 0; i < n; i++) { const c = turn + ((i + (r() - 0.5) * 0.4) / n) * TAU, w = (TAU / n) * sharp, big = 0.62 + r() * 0.55; out.a.push(c - w, c, c + w, c + TAU / n / 2); out.k.push(0.16 * big, big, 0.16 * big, -0.22); }
  return out;
}
export const evenly = (n: number, phase = 0): Ridges => ({ a: Array.from({ length: n }, (_, i) => phase + (i / n) * TAU), k: new Array<number>(n).fill(0) });
/** A trunk standing on level sections, with buttresses where `k` says so. Not capped: there is always a crown on it, or a break. */
export function bole(rings: readonly Girth[], o: Ridges, cap = false): Poly {
  const n = o.a.length, out: Poly = { p: [], f: [], g: [], crease: 60 };
  for (const q of rings) for (let i = 0; i < n; i++) { const rr = q.r * (1 + (q.k ?? 0) * o.k[i]!); out.p.push(q.p[0] + Math.sin(o.a[i]!) * rr, q.p[1], q.p[2] + Math.cos(o.a[i]!) * rr); }
  let g = 0;
  for (let j = 0; j + 1 < rings.length; j++) for (let i = 0; i < n; i++) { const a = j * n + i, b = j * n + ((i + 1) % n), c = a + n, d = b + n; out.f.push(a, b, d, a, d, c); out.g.push(g, g); g++; }
  if (cap) { const t = (rings.length - 1) * n; for (let i = 1; i + 1 < n; i++) { out.f.push(t, t + i, t + i + 1); out.g.push(g); } }
  return out;
}

/** Roots that leave a trunk, run over the ground and go into it. */
export function roots(r: Rng, n: number, trunk: number, reach: number, thick: number, rise: number, sides = 5): Poly[] {
  return Array.from({ length: n }, (_, i) => {
    const a = (i / n) * TAU + (r() - 0.5) * 0.7, k = reach * (0.65 + r() * 0.6), b = a + (r() - 0.5) * 0.7, w = thick * (0.7 + r() * 0.5), far = k * 1.35;
    // Half sunk, thinner all the way, now and then under the ground and out of it again.
    return tube([polar(a, trunk * 0.5, rise), polar(a, trunk * 1.08, rise * 0.45), add(polar(a, trunk + far * 0.28), [0, w * 0.32, 0]), add(polar((a + b) / 2, trunk + far * 0.6), [0, i % 3 === 1 ? -w * 0.42 : w * 0.02, 0]), add(polar(b, trunk + far * 0.84), [0, i % 3 === 1 ? 0 : -w * 0.35, 0]), polar(b, trunk + far * 1.05, -w)], [w, w * 0.92, w * 0.66, w * 0.44, w * 0.28, 0.02], sides);
  });
}

// ── Crowns ──
/** Leaves are gathered here in three tones, so that a crown is three parts however many clumps it has. */
export interface Crown { dark: Poly; mid: Poly; light: Poly; /** Sprays that carry blossom, berries or snow. */ bloom: Poly; hearts: Poly[] }
export const crown = (): Crown => ({ dark: cards(), mid: cards(), light: cards(), bloom: cards(), hearts: [] });
export interface Puff {
  card: Card; n: number; size: number;
  /** How the sprays lie: every way, standing, level like shelves, or hanging. */
  lay?: 'any' | 'up' | 'flat' | 'hang';
  /** Lowest and highest part of the clump that has leaves, -1..1. */
  from?: number; to?: number;
  /** Size of the dark inside that keeps the sky out, as a share of the clump. 0: none. */
  heart?: number;
  /** From afar one dark spray does. */
  few?: boolean;
  /** Where in the clump they begin, 0 middle .. 1 rim. */
  deep?: number;
  /** This share of the sprays is of another card, and wears the bloom colour. */
  bloom?: readonly [Card, number];
}
/** Painted: the masses of a crown stand apart, each with its light on top. */
const LOBED = GROWS && byGrown(false, false, true);
/** One clump of leaves round `at`, `rad` its half sizes. */
export function puff(c: Crown, r: Rng, at: V3, rad: V3, o: Puff): void {
  const from = o.from ?? -0.8, to = o.to ?? 1, turn = r() * TAU, lay = o.lay ?? 'any', deep = o.deep ?? 0.45;
  // The dark inside: dense sprays that keep the sky from showing through, never a shape of their own.
  if (o.heart) for (let i = 0; i < (o.few ? 1 : 3); i++) { const a = i * 1.05 + r(), w = (rad[0] + rad[2]) * 1.5 * o.heart, h = rad[1] * 3 * o.heart; card('canopy', [at[0], at[1] - h * 0.5, at[2]], [(r() - 0.5) * 0.7, 1, (r() - 0.5) * 0.7], [Math.sin(a), 0, Math.cos(a)], w, h, c.dark); }
  for (let i = 0; i < o.n; i++) {
    const y = mix(to, from, (i + 0.5) / o.n), q = Math.sqrt(Math.max(0, 1 - y * y)), a = turn + i * 2.39996 + r() * 0.7, k = deep + r() * (0.96 - deep), X = Math.sin(a) * q, Z = Math.cos(a) * q, s = o.size * (0.72 + r() * 0.56);
    const p: V3 = [at[0] + X * rad[0] * k, at[1] + y * rad[1] * k, at[2] + Z * rad[2] * k], light = y + (r() - 0.5) * (LOBED ? 0.35 : 0.8), wears = o.bloom !== undefined && r() < o.bloom[1], kind = wears ? o.bloom![0] : o.card, into = wears ? c.bloom : light > 0.35 ? c.light : light > -0.4 ? c.mid : c.dark;
    if (lay === 'flat') { const b = a + (r() - 0.5); card(kind, [p[0] - Math.sin(b) * s * 0.5, p[1], p[2] - Math.cos(b) * s * 0.5], [Math.sin(b), (r() - 0.5) * 0.3, Math.cos(b)], [(r() - 0.5) * 0.3, 1, (r() - 0.5) * 0.3], s, s, into); } else if (lay === 'hang') card(kind, p, [(r() - 0.5) * 0.25, -1, (r() - 0.5) * 0.25], [Math.cos(a), 0, -Math.sin(a)], s * 0.7, s, into);
    else if (lay === 'up') card(kind, [p[0], p[1] - s * 0.4, p[2]], [X * 0.5 + (r() - 0.5) * 0.4, 1, Z * 0.5 + (r() - 0.5) * 0.4], [Math.cos(a) + (r() - 0.5), 0, -Math.sin(a) + (r() - 0.5)], s, s, into);
    else card(kind, [p[0], p[1] - s * 0.18, p[2]], [X + (r() - 0.5) * 1.5, y * 0.7 + (r() - 0.35) * 1.1, Z + (r() - 0.5) * 1.5], [r() - 0.5, (r() - 0.5) * 1.2, r() - 0.5], s, s, into);
  }
}
export interface LeafPaint { round: V3; sway?: Paint['sway']; bloom?: string; glow?: number; v?: number }
/** Halfway from one colour to the other. */
export const between = (a: string, b: string, t = 0.5): string => `#${[1, 3, 5].map((i) => Math.round(mix(parseInt(a.slice(i, i + 2), 16), parseInt(b.slice(i, i + 2), 16), t)).toString(16).padStart(2, '0')).join('')}`;
/** The finished crown. */
export function leaves(c: Crown, leaf: Leaves, o: LeafPaint): Prop {
  if (GROWS) leaf = LOBED ? [between(leaf[0], leaf[1], 0.12), leaf[1], between(leaf[1], leaf[2], 0.8)] : [between(leaf[0], leaf[1], 0.35), leaf[1], between(leaf[1], leaf[2], 0.5)];
  const out: Prop = [], more = { top: 0, round: o.round, ...(o.sway ? { sway: o.sway } : {}), ...(o.glow && !o.bloom ? { glow: o.glow } : {}) }, v = o.v ?? 0.12;
  if (c.hearts.length) out.push(part(join(...c.hearts), { c: leaf[0], v: 0.04, top: 0.1, round: o.round, surf: 'leaf', ...(o.sway ? { sway: o.sway } : {}) }));
  // The tones stay close together: a crown is one thing with light on it, not a heap of coloured cards.
  if (c.dark.f.length) out.push(part(c.dark, { c: between(leaf[0], leaf[1], 0.55), v: v * 0.6, ...more }));
  if (c.mid.f.length) out.push(part(c.mid, { c: leaf[1], v, ...more }));
  if (c.light.f.length) out.push(part(c.light, { c: between(leaf[1], leaf[2], 0.7), v, ...more }));
  if (c.bloom.f.length) out.push(part(c.bloom, { c: leaf[1], v, ...more, bloom: o.bloom ?? '#f0eadc', ...(o.glow ? { glow: o.glow } : {}) }));
  return out;
}

/** A finished model somewhere else, or another size. What its paint works out from the height is worked out afresh, so leave out `fade` where that would be wrong. */
export const moved = (p: Prop, by: V3, s = 1, fade = false): Prop => p.map((q) => part(xf(q.poly, { p: by, s }), { ...q.paint, ...(Array.isArray(q.paint.round) ? { round: add(by, q.paint.round as unknown as V3, s) } : {}), ...(fade ? {} : { fade: undefined }) }));

/** Sway that begins at a height and grows with it. */
export const above = (y0: number, k: number) => (_x: number, y: number): number => Math.max(0, y - y0) * k;
/** The wind in what stands on the ground: grass, ferns, flowers. */
export const soft = (k = 0.62) => (_x: number, y: number): number => Math.max(0, y) ** 1.4 * k;

/** Mast of a tree on the horizon. */
export const pole = (h: number, r: number, c: Paint['c'], lean = 0): Prop[number] => part(tube([[0, -0.5, 0], [lean * 0.4, h * 0.5, 0], [lean, h, 0]], [r * 1.35, r, r * 0.35], 3), { c, v: 0.05, surf: 'none' });
/** A crown on the horizon: a handful of big cards leaning out of the middle. */
export function blot(c: Crown, r: Rng, kind: Card, at: V3, rx: number, ry: number, n: number, size = 1, bloom?: readonly [Card, number]): void {
  for (let i = 0; i < n; i++) { const a = i * 2.4 + r(), high = i >= n / 2, q = high ? 0.22 : 0.5, s = ry * (high ? 1.3 : 1.75) * size, wears = bloom !== undefined && i % 4 < bloom[1] * 4; card(wears ? bloom[0] : kind, [at[0] + Math.sin(a) * rx * q, at[1] + ry * (high ? -0.25 : -0.95), at[2] + Math.cos(a) * rx * q], [Math.sin(a) * (high ? 0.25 : 0.6), 1, Math.cos(a) * (high ? 0.25 : 0.6)], [Math.cos(a) + r() - 0.5, 0.2, r() - 0.5 - Math.sin(a)], rx * 1.5 * size, s, wears ? c.bloom : high ? c.light : c.mid); }
}
/** A stone, near or far, on the spot. `crease` 0 keeps every face flat. */
export const stone = (r: Rng, at: V3, s: V3, o: { detail?: number; cuts?: number; rough?: number; depth?: number; yaw?: number; tilt?: number } = {}): Poly => xf(rock(r, 1, { detail: o.detail ?? 1, cuts: o.cuts ?? 7, rough: o.rough ?? 0.07, depth: o.depth ?? 0.62, size: Math.max(s[0], s[1], s[2]) }), { s, r: [o.tilt ?? 0, o.yaw ?? r() * 6, 0], p: at });
export { card, join, loft, part, rock, tube, xf };
export type { Paint, Poly, Prop, V3 };
