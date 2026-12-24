import { mulberry32, type Rng } from '@frontier/shared';
import type { Card } from '../../../materials/surfaces.ts';
import { PAINTED } from '../../../materials/look.ts';
import { clearer, mass, type Leaves } from '../trees.ts';
import {
  TAU, above, add, along, blot, bole, crown, evenly, join, leaves, mix, mixV, part, polar, pole, puff, tube, type Crown, type Girth, type Paint, type Poly, type Prop, type Puff, type Ridges, type V3,
} from './shapes.ts';
import type { Level } from './types.ts';

/**
 * Trees with limbs. First the bones, the same for every level of detail, so that a tree does not turn
 * into another one when somebody comes near; then wood round them, then whatever hangs on them.
 */
export interface Build {
  h: number;
  /** Radius of the trunk at chest height. */
  girth: number;
  /** Shares of the height: where the lowest limb leaves the trunk, and where the trunk ends. */
  from: number; top: number;
  limbs: number;
  /** How far a limb reaches, as a share of the height. */
  reach: number;
  /** How steeply limbs climb, at the bottom of the crown and at the top. */
  rise: readonly [number, number];
  /** 0 straight .. 1 crooked. */
  crook?: number;
  /** Side branches of each limb. */
  sub?: number;
  /** Ends of the limbs sink by this share of their length. */
  droop?: number;
  /** Where the top leans to, as a share of the height; limbs follow. For trees the wind has made. */
  lean?: readonly [number, number];
  /** Share of the limbs that are dead. */
  bare?: number;
  /** How much wider the foot is than the trunk. */
  flare?: number;
  /** The upper limbs are this much shorter: 0 dome .. 1 cone. */
  cone?: number;
}
export interface Limb { p: V3[]; w: number[]; side: boolean; dead: boolean; a: number }
export interface Tip { at: V3; a: number; /** 0 lowest .. 1 highest of the crown. */ t: number; dead: boolean; side: boolean }
export interface Bones { trunk: Girth[]; limbs: Limb[]; tips: Tip[]; /** Middle and half sizes of the crown. */ mid: V3; half: V3 }

const FEET: readonly (readonly [number, number])[] = [[-0.02, 1.95], [0.012, 1.5], [0.05, 1.12], [0.12, 0.98], [0.28, 0.86], [0.5, 0.7], [0.75, 0.5], [1, 0.26]];
export function bones(o: Build, seed: number): Bones {
  const r = mulberry32(seed), crook = o.crook ?? 0.4, H = o.h * o.top, lean = o.lean ?? [0, 0], bend = crook * o.h * 0.035, phase = r() * 6, trunk: Girth[] = FEET.map(([t, k], i) => {
    const y = t * H, w = i < 2 ? 0 : bend * Math.sin(t * 4.2 + phase) * Math.min(1, t * 3), q = Math.max(0, t) ** 2.1;
    return { p: [lean[0] * o.h * q + w, y, lean[1] * o.h * q + bend * (i < 2 ? 0 : Math.cos(t * 3.6 + phase * 1.7) - 1) * Math.min(1, t * 2)], r: o.girth * (i < 3 ? 1 + (k - 1) * (o.flare ?? 1) : k), k: 0 };
  });
  const line = trunk.map((g) => g.p), limbs: Limb[] = [], tips: Tip[] = [], spin = r() * TAU, at = (y: number): { p: V3; r: number } => { let i = 0; while (i < trunk.length - 2 && line[i + 1]![1] < y) i++; const a = trunk[i]!, b = trunk[i + 1]!, k = Math.max(0, Math.min(1, (y - a.p[1]) / (b.p[1] - a.p[1]))); return { p: mixV(a.p, b.p, k), r: mix(a.r, b.r, k) }; };
  for (let i = 0; i < o.limbs; i++) {
    const t = o.limbs > 1 ? i / (o.limbs - 1) : 1, last = i === o.limbs - 1, y = o.h * mix(o.from, o.top * 0.985, t ** 0.85), s = at(y), a = spin + i * 2.39996 + (r() - 0.5) * 0.6, dead = r() < (o.bare ?? 0);
    const L = o.h * o.reach * (last ? 0.55 : 1.08 - (o.cone ?? 0.35) * t) * (0.82 + r() * 0.36), rise = last ? 1.5 : mix(o.rise[0], o.rise[1], t) * (0.8 + r() * 0.4), droop = o.droop ?? 0.1, b = a + (r() - 0.5) * crook * 0.9, w = Math.min(s.r * 0.72, o.girth * (0.5 - 0.24 * t));
    const out = (k: number, up: number, q: number): V3 => { const d = polar(mix(a, b, k), L * k), l = k * k * L * 0.9; return [s.p[0] + d[0] + lean[0] * l, s.p[1] + up * L + (r() - 0.5) * crook * L * 0.14 * q, s.p[2] + d[2] + lean[1] * l]; };
    const p: V3[] = [s.p, out(0.26, rise * 0.17, 0.5), out(0.55, rise * 0.44, 1), out(0.8, rise * 0.74 - droop * 0.3, 1), out(1, rise * 0.95 - droop, 0.6)], ws = [w, w * 0.8, w * 0.56, w * 0.32, 0.02];
    limbs.push({ p, w: ws, side: false, dead, a }); tips.push({ at: p[4]!, a, t, dead, side: false });
    for (let j = 0; j < (o.sub ?? 1); j++) {
      const k = 0.38 + 0.3 * (j / Math.max(1, (o.sub ?? 1) - 0.5)) + r() * 0.1, c = a + (j % 2 ? -1 : 1) * (0.75 + r() * 0.6), l = L * (0.42 + r() * 0.2) * (1.1 - k * 0.4), f = along(p, k), up = rise * 0.55 + 0.1 + r() * 0.3, e: V3 = [f[0] + Math.sin(c) * l + lean[0] * l * 0.7, f[1] + l * up, f[2] + Math.cos(c) * l + lean[1] * l * 0.7];
      limbs.push({ p: [f, add(mixV(f, e, 0.52), [0, -l * 0.07, 0]), e], w: [w * 0.44, w * 0.26, 0.014], side: true, dead, a: c }); tips.push({ at: e, a: c, t, dead, side: true });
    }
  }
  const live = tips.filter((q) => !q.dead), from = live.length ? live : tips, lo: [number, number, number] = [1e9, 1e9, 1e9], hi: [number, number, number] = [-1e9, -1e9, -1e9];
  for (const q of from) for (const i of [0, 1, 2] as const) { lo[i] = Math.min(lo[i], q.at[i]); hi[i] = Math.max(hi[i], q.at[i]); }
  return { trunk, limbs, tips, mid: [(lo[0] + hi[0]) / 2, (lo[1] + hi[1]) / 2, (lo[2] + hi[2]) / 2], half: [(hi[0] - lo[0]) / 2, (hi[1] - lo[1]) / 2, (hi[2] - lo[2]) / 2] };
}

/** Trunk and limbs. From afar the crown hides the lesser ones, so only what is bare or thick stays. */
export function wood(b: Bones, l: Level, ridge?: Ridges, sides = 9): Poly[] {
  const out = [bole(l ? b.trunk.filter((_, i) => i !== 1 && i !== 3 && i !== 5) : b.trunk, l ? evenly(6) : ridge ?? evenly(sides))];
  b.limbs.forEach((q, i) => {
    if (l && !q.dead && (q.side || i % 2)) return;
    out.push(l ? tube(q.side ? [q.p[0]!, q.p[2]!] : [q.p[0]!, q.p[2]!, q.p[4]!], q.side ? [q.w[0]!, 0.02] : [q.w[0]!, q.w[2]!, 0.03], 3) : tube(q.p, q.w, q.side ? 4 : 6));
  });
  return out;
}

/** Bark: base colour, a lighter one where the light falls, and moss on what looks up and near the ground. */
export const bark = (dark: string, light: string, moss?: string, mossTo = 2.5): Paint['c'] => (f) => (moss && (f.ny > 0.42 || (f.y < mossTo && f.nx + f.nz * 0.4 < -0.35)) ? moss : f.g % 5 === 2 ? light : dark);

export interface Leafy extends Build {
  leaf: Leaves; bark: Paint['c'];
  card: Card;
  /** Half width of a clump in metres, its height as a share of that, sprays in it, their size in metres. */
  clump: number; flat: number; n: number; size: number;
  heart?: number; lay?: Puff['lay']; /** Blossom or berries: colour, and which share of the sprays has them. */ bloom?: readonly [string, number, Card?]; ridge?: Ridges; sway?: number; v?: number; surf?: Paint['surf'];
  /** Whatever else hangs on it, near only. */
  extra?: (b: Bones, r: Rng) => Prop;
  /** Clumps along the limbs as well, not only at their ends: 0..1. */
  inner?: number;
  /** Clumps that close the crown above and between the limbs. */
  fill?: number;
}
/** A leafy tree at any distance. */
export function leafy(o: Leafy, seed: number, l: Level): Prop {
  const b = bones(o, seed), r = mulberry32(seed * 7 + 3), c = crown(), sway = above(o.h * 0.3, o.sway ?? 0.014), round: V3 = [b.mid[0], b.mid[1] - b.half[1] * 0.7, b.mid[2]];
  if (l === 2) {
    blot(c, r, o.card, b.mid, b.half[0] + o.clump * 0.9, b.half[1] + o.clump * o.flat, 8, 1, o.bloom && [o.bloom[2] ?? 'blossom', o.bloom[1]]);
    return [pole(b.mid[1], o.girth, o.bark, (o.lean?.[0] ?? 0) * o.h * 0.5), ...leaves(c, o.leaf, { round, ...(o.bloom ? { bloom: o.bloom[0] } : {}) })];
  }
  if (PAINTED) {
    // The same tree with fewer, larger and rounder parts: one mass on every living limb, and one on top.
    const leaf = clearer(o.leaf), out: Prop = [part(join(...wood({ ...b, trunk: b.trunk.map((g) => ({ ...g, r: g.r * 1.22 })) }, l, o.ridge)), { c: o.bark, v: 0.05, top: 0.12, surf: o.surf ?? 'bark', sway: above(o.h * 0.45, 0.004) })], ends = b.tips.filter((t) => !t.dead && !t.side), R = Math.max(o.clump * 1.28, Math.min(b.half[0], b.half[2]) * 0.52), flat = Math.max(0.62, Math.min(0.95, o.flat * 1.05));
    for (const t of ends) out.push(...mass(r, { at: [t.at[0], t.at[1] + R * flat * 0.2, t.at[2]], r: R * (0.86 + r() * 0.3), flat }, leaf, l ? 1 : 0, sway));
    if (b.half[1] > 0.5) out.push(...mass(r, { at: [b.mid[0], b.mid[1] + b.half[1] * 0.72, b.mid[2]], r: R * 1.12, flat }, leaf, l ? 1 : 0, sway));
    if (o.bloom) { const wears = crown(); for (const t of ends) puff(wears, r, [t.at[0], t.at[1] + R * 0.35, t.at[2]], [R * 1.06, R * flat * 1.06, R * 1.06], { card: o.bloom[2] ?? 'blossom', n: l ? 2 : 6, size: R * 0.8, bloom: [o.bloom[2] ?? 'blossom', 1], from: 0, deep: 0.85 }); out.push(...leaves(wears, leaf, { round, sway, bloom: o.bloom[0] })); }
    if (o.extra && !l) out.push(...o.extra(b, r));
    return out;
  }
  clothe(c, r, b, o, l);
  const out: Prop = [part(join(...wood(b, l, o.ridge)), { c: o.bark, v: 0.06, top: 0.12, fade: [0, o.h * 0.28, 0.66], surf: o.surf ?? 'bark', sway: above(o.h * 0.45, 0.004) }), ...leaves(c, o.leaf, { round, sway, ...(o.bloom ? { bloom: o.bloom[0] } : {}), ...(o.v ? { v: o.v } : {}) })];
  if (o.extra && !l) out.push(...o.extra(b, r));
  return out;
}
/** Leaves on every living tip. */
export function clothe(c: Crown, r: Rng, b: Bones, o: Pick<Leafy, 'card' | 'clump' | 'flat' | 'n' | 'size' | 'heart' | 'lay' | 'inner' | 'fill' | 'bloom'>, l: Level): void {
  const n = l ? 3 : o.n, size = o.size * (l ? 1.95 : 1), more: Pick<Puff, 'lay' | 'bloom' | 'few'> = { few: l > 0, ...(o.lay ? { lay: o.lay } : {}), ...(o.bloom ? { bloom: [o.bloom[2] ?? 'blossom', o.bloom[1]] } : {}) };
  // A dome over the ends of the limbs, or one would look into the crown from every hill.
  for (let i = 0; i < (o.fill ?? 0); i++) { const y = 0.95 - (0.75 * (i + 0.5)) / o.fill!, q = Math.sqrt(1 - y * y), a = i * 2.4 + 1, k = o.clump * (0.9 + r() * 0.3); puff(c, r, [b.mid[0] + Math.sin(a) * q * b.half[0] * 0.62, b.mid[1] + y * (b.half[1] + o.clump * 0.45), b.mid[2] + Math.cos(a) * q * b.half[2] * 0.62], [k, k * o.flat, k], { card: o.card, n, size, heart: o.heart ?? 0, ...more }); }
  for (const [i, t] of b.tips.entries()) {
    if (t.dead) continue;
    const k = o.clump * (t.side ? 0.78 : 1) * (0.82 + r() * 0.36), at: V3 = [t.at[0], t.at[1] + k * o.flat * 0.3, t.at[2]];
    puff(c, r, at, [k, k * o.flat, k], { card: o.card, n: Math.max(3, Math.round(n * (t.side ? 0.75 : 1))), size, heart: o.heart ?? 0, ...more });
    const limb = b.limbs[i];
    if (o.inner && limb && !t.side && !l && r() < o.inner) puff(c, r, along(limb.p, 0.6), [k * 0.7, k * o.flat * 0.7, k * 0.7], { card: o.card, n: Math.round(n * 0.5), size, ...more });
  }
}
/** Curtains hung from the limbs: moss, creepers. `n` pieces of up to `len` metres; none ends lower than `clear`. */
export function drape(b: Bones, r: Rng, kind: Card, n: number, len: number, w: number, clear: number, into: Poly, card: (kind: Card, at: V3, up: V3, face: V3, w: number, h: number, into: Poly) => Poly): void {
  for (let i = 0; i < n; i++) {
    const q = b.limbs[Math.floor(r() * b.limbs.length)]!, p = along(q.p, 0.2 + r() * 0.7), a = q.a + Math.PI / 2 + (r() - 0.5) * 0.9, l = Math.min(len * (0.45 + r() * 0.55), p[1] - clear);
    if (l > 0.5) card(kind, [p[0], p[1] + 0.05, p[2]], [0, -1, 0], [Math.sin(a), 0, Math.cos(a)], w * (0.7 + r() * 0.6), l, into);
  }
}
