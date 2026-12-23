import type { PlaceStructureKind } from '@frontier/shared';
import { card } from '../../../materials/geo/index.ts';
import type { Detail } from '../carpentry.ts';
import { part, type Prop } from '../prop.ts';
import type { KitEntry } from '../structures.ts';
import { TAU, add, apex, archStones, block, circle, drift, fallen, join, loft, pointed, ragged, ringOf, rnd, rock, shaft, tube, wall, xf, type Paint, type Poly, type V3 } from './masonry.ts';

/**
 * The order that built on the river, before the river had other ideas. Pale stone, pointed arches, thin
 * walls between strong piers; a green line shows how high the water has stood.
 */
const WET = 1.25;
const ashlar = (h: number, wet = WET): Paint => ({ c: (f) => (f.y < wet && f.ny < 0.7 ? (f.g % 3 ? '#5d6448' : '#4b5340') : f.ny > 0.65 ? '#767e5a' : f.g % 5 === 1 ? '#a19f8e' : '#8a8a7a'), v: 0.06, top: 0.12, fade: [-0.3, h * 0.3, 0.68], surf: 'brick' });
const cut = (h: number, wet = WET): Paint => ({ ...ashlar(h, wet), c: (f) => (f.y < wet ? '#626950' : f.ny > 0.65 ? '#8a9070' : f.g % 4 === 1 ? '#bab6a4' : '#a5a292'), surf: 'bone' });
const lead = { c: '#4c5a58', v: 0.08, surf: 'metal' as const };
const GLASS = ['#3f6f86', '#8a3a3a', '#b08a3c', '#4c7a5a'];

/** Ivy over an edge that has nothing to do any more. */
function ivy(seed: number, at: readonly V3[], len: number, d: Detail): Prop {
  const r = rnd(seed), leaf: Poly = { p: [], f: [], g: [], uv: [], crease: 0 };
  for (const p of at) for (let k = 0; k < (d ? 1 : 3); k++) { const a = r() * 0.8 - 0.4, l = len * (0.5 + r() * 0.6); card(k % 2 ? 'hanging' : 'bough', add(p, [(r() - 0.5) * 0.9, 0.1, 0]), [a * 0.4, -1, 0.05], [0.1, 0, 1], (d ? 1.6 : 1.1) * (0.7 + r() * 0.5), l, leaf); }
  return [part(leaf, { c: '#4c6434', v: 0.18, top: 0, round: [0, 2, -6], sway: (_x, y) => Math.max(0, 6 - y) * 0.006 })];
}
/** Thin stone bars in a pointed window: a mullion, and a ring where it forks. */
function tracery(w: number, sill: number, spring: number, z: number, d: Detail): Poly[] {
  const top = spring + apex(w), n = d ? 4 : 6, bar = 0.07;
  return [xf(block(0.14, spring - sill + 0.2, 0.2, { y0: 0 }), { p: [0, sill, z] }), ...[-1, 1].flatMap((s) => [tube([[s * w * 0.25 - w * 0.25 * s, spring, z], [s * w * 0.12, spring + w * 0.3, z], [s * w * 0.25, spring + w * 0.42, z], [s * w * 0.4, spring + w * 0.25, z], [s * w * 0.5, spring, z]], [bar], n)]), ringOf(circle(d ? 6 : 10, w * 0.17, [0, spring + (top - spring) * 0.6, z]), bar, n)];
}

/** The west front: a door for a thousand people, and a window for God. */
function front(v: number, d: Detail): Prop {
  const r = rnd(41 + v), W = 5.4, cy = 9.2, R = 1.75, top = ragged(3 + v, 1.3), gable = (x: number): number => { const g = 15.2 - Math.abs(x) * 1.05; return x > 1.2 + v ? Math.min(g, 11.8 - (x - 1.2 - v) * 1.1 + top(x)) : g; }, door = 3.05, spring = 3.1, arch = (x: number): number => (Math.abs(x) < door / 2 ? spring + pointed(door, x) : -0.4), hole = (x: number, s: number): number => cy + s * Math.sqrt(Math.max(0, R * R - x * x)), n = d ? 14 : 30, z0 = -0.65, z1 = 0.55;
  const out: Prop = [part(join(wall(-W, W, n, (x) => Math.max(arch(x), -0.4), (x) => (Math.abs(x) < R ? hole(x, -1) : cy), z0, z1), wall(-W, W, n, (x) => (Math.abs(x) < R ? hole(x, 1) : cy), (x) => Math.max(cy + 0.05, gable(x)), z0, z1)), ashlar(14))], trim: Poly[] = [];
  // Three arches, one inside the other.
  for (let k = 0; k < (d ? 1 : 3); k++) trim.push(...archStones(door + k * 0.62, spring, z1 + 0.32 - k * 0.12, 0.27, 0.42, d ? 4 : 8));
  for (const s of [-1, 1]) { for (let k = 0; k < (d ? 1 : 3); k++) trim.push(...shaft(spring, 0.26, 0, d ? 5 : 8, { at: [s * (door / 2 + 0.12 + k * 0.32), 0, z1 + 0.32 - k * 0.12] })); trim.push(xf(block(1.25, 9.6 - (s > 0 ? 2.2 : 0), 1.6, { y0: -0.4, tx: 0.8, tz: 0.72 }), { p: [s * (W - 0.35), 0, 0.2] })); }
  // The rose.
  trim.push(ringOf(circle(d ? 10 : 20, R, [0, cy, z1]), 0.2, d ? 4 : 6)); if (!d) { trim.push(ringOf(circle(12, R * 0.34, [0, cy, 0.1]), 0.09, 5)); for (let i = 0; i < 8; i++) { const a = (i / 8) * TAU; if (i === 2 + v) continue; trim.push(tube([[Math.sin(a) * R * 0.34, cy + Math.cos(a) * R * 0.34, 0.1], [Math.sin(a) * R, cy + Math.cos(a) * R, 0.1]], [0.07], 5), ringOf(circle(7, R * 0.2, [Math.sin(a + TAU / 16) * R * 0.76, cy + Math.cos(a + TAU / 16) * R * 0.76, 0.1]), 0.045, 4)); } }
  trim.push(xf(loft([{ y: 0, r: 0.42 }, { y: 1.3, r: 0.3 }, { y: 3.1, r: 0.02 }], { n: d ? 4 : 8 }), { p: [-(W - 0.35), 9.1, 0.2] }), xf(block(W * 2 - 1.6, 0.26, 0.36), { p: [0, 6.75, z1 + 0.08] }));
  out.push(part(join(...trim), cut(12)));
  if (d) return out;
  // A few panes are left, and they are the only colour for a mile.
  out.push(part(join(...[1, 3, 4, 6].map((i) => { const a = (i / 8) * TAU + TAU / 16; return xf(loft([{ y: -0.02, r: R * 0.19 }, { y: 0.02, r: R * 0.19 }], { n: 7 }), { r: [Math.PI / 2, 0, 0], p: [Math.sin(a) * R * 0.76, cy + Math.cos(a) * R * 0.76, 0.1] }); })), { c: (f) => GLASS[f.g % 4]!, glow: 0.35, v: 0.2, surf: 'none' }), part(join(...fallen(r, 9, [4.8, 2.6], 0.8, 1.2).filter((p) => Math.abs(p.p[0]!) > 2.1)), cut(1, 0.2)), ...ivy(7 + v, [[2.6 + v, 10.2, z1 + 0.1], [4.2, 8.6, z1 + 0.1], [-3.2, 6.7, z1 + 0.2]], 3.2, d));
  return out;
}
/** One bay of the nave: a pier, a tall window, and as much of the wall as is left. */
function bay(v: number, d: Detail): Prop {
  const r = rnd(61 + v), w = 1.9, sill = 2.1, spring = 4.4, H = [7.4, 6.6, 3.1][v]!, crumble = ragged(5 + v, [0.5, 2.4, 1.6][v]!), hi = (x: number): number => Math.max(sill * 0.7, H - (v ? Math.max(0, crumble(x) + (v === 1 ? Math.max(0, x) * 0.5 : 0)) : Math.max(0, crumble(x) * 0.4))), n = d ? 8 : 20, z = 0.42, out: Prop = [];
  const parts = [...[-1, 1].map((s) => wall(Math.min(s * 3.02, (s * w) / 2), Math.max(s * 3.02, (s * w) / 2), n >> 1, () => -0.4, hi, -z, z)), wall(-w / 2, w / 2, 3, () => -0.4, (x) => Math.min(hi(x), sill), -z, z)];
  // Over the window the wall only stands where it still reaches that far up.
  if (v < 2) parts.push(wall(-w / 2 - 0.01, w / 2 + 0.01, d ? 4 : 10, (x) => spring + pointed(w, x), (x) => Math.max(spring + pointed(w, x) + 0.02, hi(x)), -z, z));
  out.push(part(join(...parts), ashlar(6)));
  const trim: Poly[] = [xf(block(0.95, Math.min(H - 0.6, 6.2), 1.35, { y0: -0.4, tz: 0.6 }), { p: [-2.5, 0, 0.12] }), xf(block(w + 0.5, 0.2, 1.1), { p: [0, sill, 0] })];
  if (v === 0) trim.push(...archStones(w, spring, z, 0.24, 0.22, d ? 4 : 7), ...tracery(w, sill, spring, 0, d), xf(block(6.05, 0.3, 1.15), { p: [0, H - 0.35, 0] })); else if (v === 1) trim.push(...archStones(w, spring, z, 0.24, 0.22, d ? 4 : 7, (i, s) => s > 0 && i > 3), xf(block(0.14, 1.5, 0.2, { y0: 0 }), { p: [0, sill, 0], r: [0, 0, 0.05] }));
  out.push(part(join(...trim), cut(6)));
  if (!d) out.push(part(join(...fallen(r, v ? 9 : 3, [2.8, 1.8], 0.46, 0.7)), cut(1, 0.2)), ...ivy(17 + v, v === 2 ? [[1.4, 2.4, z + 0.05]] : [[1.9, H - 1.2, z + 0.05], [-1.4, H - 0.4, z + 0.05]], v === 2 ? 1.6 : 3, d));
  return out;
}
function freeArch(v: number, d: Detail): Prop {
  const w = 3.8, spring = 3.5, r = rnd(71 + v), broken = v === 1, n = d ? 5 : 9, out: Prop = [part(join(...[-1, 1].flatMap((s) => shaft(broken && s > 0 ? 2.6 : spring, 0.72, d ? 0 : 4, d ? 6 : 9, { at: [s * (w / 2 + 0.52), 0, 0], head: !(broken && s > 0) }))), cut(4)), part(join(...archStones(w, spring, 0, 0.62, 0.85, n, (i, s) => broken && s > 0 && i < n * 0.6), ...(broken ? [] : [xf(block(0.42, 0.86, 0.92, { tx: 1.35, bev: d ? 0 : 0.04 }), { p: [0, spring + apex(w) + 0.36, 0] }), wall(-w / 2 - 0.6, w / 2 + 0.6, d ? 6 : 12, (x) => spring + (Math.abs(x) < w / 2 ? pointed(w, x) : 0) + 0.55, (x) => spring + apex(w) + 0.95 - ragged(v + 2, 0.7)(x), -0.3, 0.3)])), ashlar(6))];
  if (!d) out.push(part(join(...fallen(r, broken ? 8 : 3, [2.9, 1.7], 0.6, 0.8).filter((p) => Math.abs(p.p[0]!) > 1.9)), cut(1, 0.2)), ...ivy(27 + v, [[-1.9, 5.2, 0.35], [broken ? -2.4 : 1.7, 4.6, 0.35]], 2.4, d));
  return out;
}
/** Seven shafts of one pier. The vault it carried is lying round it. */
function pier(v: number, d: Detail): Prop {
  const h = [7, 4.2, 6.2][v]!, r = rnd(81 + v), out: Poly[] = shaft(h, 0.8, d ? 0 : 4, d ? 7 : 9, { head: v !== 1 });
  if (v !== 1) for (let i = 0; i < (d ? 2 : 4); i++) { const a = i * (TAU / (d ? 2 : 4)) + 0.4, l = v === 0 ? 1.7 : 0.9; out.push(tube([[Math.sin(a) * 0.35, h - 0.1, Math.cos(a) * 0.35], [Math.sin(a) * (0.5 + l * 0.35), h + l * 0.75, Math.cos(a) * (0.5 + l * 0.35)], [Math.sin(a) * (0.6 + l), h + l * 1.15, Math.cos(a) * (0.6 + l)]], [0.24, 0.2, 0.17], d ? 4 : 6)); }
  if (v === 1) out.push(xf(loft([{ y: 0, r: 0.62 }, { y: 1.5, r: 0.6 }], { n: d ? 6 : 10 }), { r: [Math.PI / 2 - 0.08, 0.6, 0], p: [0.7, -0.3, 0.3] }));
  if (!d) out.push(...fallen(r, 5, [1.2, 1.3], 0.4, 0.8));
  return [part(join(...out), cut(6))];
}
/** The bell tower. It leans a hand's breadth, and everybody in Hollowdown knows in which direction. */
function tower(v: number, d: Detail): Prop {
  const H = [19, 15.5][v]!, out: Prop = [], walls: Poly[] = [], trim: Poly[] = [], q = 2.7, belfry = 11.4, w = 1.35, n = d ? 6 : 14, top = ragged(9 + v * 3, v ? 3 : 1.1);
  for (let s = 0; s < 4; s++) {
    const turn = (p: Poly): Poly => xf(p, { r: [0, (s * Math.PI) / 2, 0] }), hi = (x: number): number => Math.max(belfry + 0.4, H - Math.max(0, top(x + s * 7)) - (v && s === 1 ? 2.2 : 0)), open = (x: number): number => { for (const c of [-1.05, 1.05]) if (Math.abs(x - c) < w / 2) return belfry + 1.9 + pointed(w, x - c); return belfry; };
    walls.push(turn(wall(-q, q, n, () => -0.4, () => belfry, q - 0.6, q)), turn(wall(-q, q, n * 2, open, (x) => Math.max(open(x) + 0.02, hi(x)), q - 0.6, q)));
    // Lancets, blind below and open where the bells are.
    if (!d) for (const c of [-1.05, 1.05]) trim.push(...archStones(w, belfry + 1.9, q, 0.18, 0.24, 5).map((p) => turn(xf(p, { p: [c, 0, 0] }))));
    trim.push(...[4.2, 8.0, belfry].map((y) => turn(xf(block(q * 2 + 0.3, 0.26, 0.3), { p: [0, y, q + 0.02] }))), turn(xf(block(0.95, 9.4, 0.95, { y0: -0.4, tx: 0.78, tz: 0.78 }), { p: [q - 0.1, 0, q - 0.1] })));
    if (!d && s % 2 === 0) trim.push(...archStones(1.1, 5.9, q + 0.02, 0.16, 0.14, 5).map((p) => turn(p)));
  }
  out.push(part(join(...walls), ashlar(16)), part(join(...trim), cut(12)), part(xf(block(1.1, 1.9, 0.1), { p: [0, 1.2, q + 0.03] }), { c: '#3b2f26', v: 0.05, surf: 'timber' }), part(join(xf(block(0.95, 2.1, 0.08), { p: [0, 5.5, q + 0.02] }), xf(block(0.95, 2.1, 0.08), { p: [0, 5.5, -q - 0.02] })), { c: '#141617', v: 0, surf: 'none' }));
  if (d) return out;
  out.push(part(xf(join(...bellParts(1.0)), { p: [0, belfry + 0.7, 0] }), { ...lead, c: '#5f6f5c' }), part(xf(block(4.6, 0.3, 0.3), { p: [0, belfry + 2.4, 0] }), { c: '#453628', surf: 'timber' }), ...ivy(37 + v, [[-1.8, 8, q + 0.1], [1.2, 6, q + 0.1], [2, 10.8, q + 0.1]], 4, d));
  return out;
}
const bellParts = (k: number): Poly[] => [loft([{ y: 0, r: 0.78 * k }, { y: 0.1 * k, r: 0.8 * k }, { y: 0.35 * k, r: 0.62 * k }, { y: 0.9 * k, r: 0.5 * k }, { y: 1.25 * k, r: 0.42 * k }, { y: 1.42 * k, r: 0.16 * k }], { n: 14 }), loft([{ y: 1.4 * k, r: 0.1 * k }, { y: 1.62 * k, r: 0.12 * k }], { n: 6 })];
function bell(v: number, d: Detail): Prop {
  const n = d ? 7 : 16, body = xf(loft([{ y: 0, r: 1.0 }, { y: 0.14, r: 1.03 }, { y: 0.45, r: 0.8 }, { y: 1.15, r: 0.65 }, { y: 1.6, r: 0.55 }, { y: 1.82, r: 0.2 }], { n, capBot: false }), { r: [0.42 + v * 0.3, 0.5 + v, 0.2], p: [0, 0.02, 0] }), out: Prop = [part(body, { c: (f) => (f.g % 7 === 2 ? '#8a7a4c' : f.ny > 0.3 ? '#6f8c78' : '#55695c'), v: 0.08, top: 0.16, fade: [0, 0.8, 0.6], surf: 'metal' }), part(drift(rnd(5), [0, -0.12, 0], [1.35, 0.34, 1.25], d ? 6 : 12), { c: '#5a5a40', v: 0.07, surf: 'mud' })];
  // It cracked when it hit the ground; the crack runs from the lip to the crown.
  if (!d) out.push(part(xf(tube([[0.2, 0.06, 1.03], [0.32, 0.5, 0.8], [0.18, 0.95, 0.72], [0.26, 1.35, 0.62]], [0.035, 0.028, 0.02, 0.004], 4), { r: [0.42 + v * 0.3, 0.5 + v, 0.2] }), { c: '#1c1f1d', v: 0, surf: 'none' }));
  return out;
}
/** Somebody important, lying down. His hands are folded, and one of them is a later addition. */
function tomb(v: number, d: Detail): Prop {
  const n = d ? 6 : 10, open = v === 1, lid: V3 = open ? [0.42, 0, 0.1] : [0, 0, 0], out: Prop = [part(join(block(1.5, 0.95, 2.7, { y0: -0.2, bev: d ? 0 : 0.05 }), xf(block(1.7, 0.16, 2.9), { p: [0, 0.02, 0] })), cut(1.4, 0.25)), part(xf(block(1.6, 0.2, 2.8, { bev: 0.04 }), { p: add(lid, [0, 0.86, 0]), r: [0, open ? 0.22 : 0, open ? -0.05 : 0] }), cut(1.4, 0))];
  if (d) return out;
  out.push(part(join(...[-1, 1].flatMap((s) => [-0.9, 0, 0.9].map((z) => xf(join(...archStones(0.5, 0.35, 0, 0.07, 0.06, 3)), { r: [0, (s * Math.PI) / 2, 0], p: [s * 0.78, 0, z] })))), cut(1.4, 0)));
  if (open) return [...out, part(block(1.1, 0.02, 2.2, { y0: 0.78 }), { c: '#111412', v: 0, surf: 'none' })];
  const lying = (p: Poly): Poly => xf(p, { r: [-Math.PI / 2, 0, 0], p: [0, 1.02, 1.1] });
  out.push(part(join(lying(loft([{ y: 0, rx: 0.2, rz: 0.14 }, { y: 0.7, rx: 0.26, rz: 0.16 }, { y: 1.3, rx: 0.36, rz: 0.19 }, { y: 1.62, rx: 0.3, rz: 0.17 }, { y: 1.75, rx: 0.1, rz: 0.1 }], { n })), xf(rock(rnd(3), 0.17, { detail: 1, cuts: 0, rough: 0.04 }), { p: [0, 1.08, -0.83] }), xf(block(0.5, 0.12, 0.34, { bev: 0.04 }), { p: [0, 0.99, -0.86] }), xf(block(0.12, 0.09, 0.3, { bev: 0.03 }), { p: [0, 1.24, -0.1] }), xf(block(0.09, 0.05, 1.35), { p: [0, 1.22, 0.45] })), cut(1.4, 0)));
  return out;
}
/** A saint with a lantern. The lantern has been empty for longer than the chapel. */
function saint(v: number, d: Detail): Prop {
  const n = d ? 7 : 14, stone = cut(3, 0.35), robe = loft([{ y: 0.9, rx: 0.46, rz: 0.38 }, { y: 1.3, rx: 0.36, rz: 0.3 }, { y: 2.1, rx: 0.3, rz: 0.24, z: 0.03 }, { y: 2.65, rx: 0.35, rz: 0.22 }, { y: 2.85, rx: 0.16, rz: 0.14 }], { n }), out: Poly[] = [block(1.3, 0.5, 1.3, { y0: -0.3, bev: 0.05 }), block(1.0, 0.75, 1.0, { y0: 0.18, tx: 0.86, tz: 0.86 }), robe];
  if (v !== 1) out.push(xf(loft([{ y: 0, r: 0.13 }, { y: 0.16, r: 0.19 }, { y: 0.34, r: 0.15 }, { y: 0.44, r: 0.03 }], { n }), { p: [0, 2.8, 0.05], r: [0.22, 0, 0] }));
  out.push(tube([[0.3, 2.55, 0.05], [0.42, 2.1, 0.22], [0.22, 1.95, 0.46]], [0.12, 0.1, 0.06], d ? 4 : 7), tube([[-0.3, 2.55, 0.05], [-0.4, 2.15, 0.25], [-0.16, 2.0, 0.46]], [0.12, 0.1, 0.06], d ? 4 : 7));
  if (!d) out.push(xf(block(0.18, 0.28, 0.18), { p: [0.05, 1.72, 0.52] }), ringOf(circle(8, 0.08, [0.05, 1.94, 0.52]), 0.015, 4), ...Array.from({ length: 7 }, (_, i) => { const a = -1.2 + i * 0.4; return tube([[Math.sin(a) * 0.44, 0.92, Math.cos(a) * 0.36], [Math.sin(a) * 0.32, 2.0, Math.cos(a) * 0.27]], [0.035, 0.015], 4); }));
  const prop: Prop = [part(join(...out), stone)];
  if (!d && v === 2) prop.push(part(xf(block(0.12, 0.2, 0.12), { p: [0.05, 1.72, 0.52] }), { c: '#a8e0b0', glow: 0.8, v: 0, surf: 'none' }));
  return prop;
}
const many = (variants: number, build: KitEntry['build']): KitEntry => ({ variants, build });
export const ABBEY = {
  abbey_front: many(2, front), abbey_wall: many(3, bay), abbey_arch: many(2, freeArch), abbey_pillar: many(3, pier), abbey_tower: many(2, tower), abbey_tomb: many(2, tomb), abbey_saint: many(3, saint), fallen_bell: many(2, bell),
} satisfies Partial<Record<PlaceStructureKind, KitEntry>>;
