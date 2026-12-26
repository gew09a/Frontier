import { FOOTPRINTS, mulberry32, type StructureKind } from '@frontier/shared';
import { block, join, loft, rock, tube, warp, xf, type Paint, type Poly, type V3 } from '../../../materials/geo/index.ts';
import { iron, plank, rope, stone, timber, type Detail } from '../carpentry.ts';
import { vegetables } from '../greens.ts';
import { PAL } from '../palette.ts';
import { part, type Prop } from '../prop.ts';

/** What a place on a slope and by the water needs besides houses. All of it reaches further down than it has to: the rest is under the ground. */
const DEEP = 4.2;
const FIELD: Paint = { ...stone(DEEP, '#746c5c', '#565046'), fade: [-DEEP, -DEEP * 0.4, 0.8] };

/** Kinds that can stand on a slope, each with a footing of its own size. The number of the variant is the place in this list. */
export const FOOTED: readonly StructureKind[] = ['cottage', 'longhouse', 'townhouse', 'fine_house', 'inn', 'storehouse', 'smithy', 'chapel', 'armory', 'guildhall', 'keep', 'stables', 'watch_house', 'warehouse', 'harbour_house', 'worksite', 'windmill', 'grand_spire', 'store', 'gable_house', 'high_house', 'merchant_house', 'minster', 'great_tower', 'byre', 'tithe_barn', 'crypt', 'barn', 'lodge', 'wagon_house', 'mead_hall', 'mud_house', 'host_hall', 'host_barracks', 'stone_gate', 'palisade_gate', 'great_gate', 'tolbooth', 'round_tower', 'watchtower'];
export function footing(v: number, d: Detail): Prop {
  const f = FOOTPRINTS[FOOTED[v]!];
  if (f.k === 'circle') return [part(loft([{ y: -DEEP, r: f.r * 1.12 }, { y: 0, r: f.r + 0.1 }], { n: d ? 8 : 16 }), FIELD)];
  // One goes through between them: a pier under each side, and nothing in the way.
  if (f.k === 'gate') { const w = f.hx - f.open + 0.3, z = f.hz * 2 + 0.3; return [part(join(...[-1, 1].map((s) => xf(block(w * 1.08, DEEP, z * 1.04, { y0: -DEEP, tx: 0.93, tz: 0.96, ...(d ? {} : { bev: 0.05 }) }), { p: [s * (f.hx + f.open) / 2, 0, 0] }))), FIELD)]; }
  if (f.k !== 'box') return [];
  const w = f.hx * 2 + 0.24, z = f.hz * 2 + 0.24, out: Prop = [part(block(w * 1.03, DEEP, z * 1.03, { y0: -DEEP, tx: 0.97, tz: 0.97 }), FIELD)];
  // Big stones at the corners, where the weight is.
  if (!d) out.push(part(join(...[-1, 1].flatMap((sx) => [-1, 1].flatMap((sz) => [0, 1, 2, 3].map((i) => xf(block(i % 2 ? 0.7 : 0.5, 0.46, i % 2 ? 0.5 : 0.7, { bev: 0.04 }), { p: [sx * (w / 2 - 0.2 + i * 0.012), -0.3 - i * 0.52, sz * (z / 2 - 0.2 + i * 0.012)] }))))), { ...FIELD, c: '#807767', fade: [-9, -8, 1] }));
  return out;
}

/** Down from a door that ended up above the street. The top step is at the sill. */
export function steps(_v: number, d: Detail): Prop {
  const out: Poly[] = [], n = d ? 5 : 11, rise = d ? 0.42 : 0.19, run = d ? 0.66 : 0.3;
  // Each step is a block down to the lowest one: from the side it is a wall, not a ladder.
  for (let i = 0; i < n; i++) out.push(xf(block(1.9 + i * 0.03, rise * (n - i), run + 0.02, { y0: -rise * n }), { p: [0, 0, 0.16 + i * run] }));
  return [part(join(...out), { ...stone(2.6, '#7d7566', '#5e574c'), fade: [-9, -8, 1] })];
}

/** Beds with something to eat in them. Lies on the ground, 5.2 by 3. */
export function garden(v: number, d: Detail): Prop {
  const out: Prop = [part(block(5.3, 0.14, 3.1, { y0: -0.1 }), { c: '#4c3e30', v: 0.06, surf: 'earth' })], r = mulberry32(v * 13 + 5);
  const rows = 3, leaves: Poly[] = [], tall: Poly[] = [], low: V3[] = [], high: V3[] = [];
  for (let i = 0; i < rows; i++) {
    const z = -1 + i;
    out.push(part(xf(block(4.9, 0.18, 0.62, { y0: 0, tz: 0.7 }), { p: [0, 0.02, z] }), { c: '#574735', v: 0.08, surf: 'earth' }));
    if (!d) { for (let k = 0; k < 10; k++) (i === v % 3 ? high : low).push([-2.2 + (k * 4.4) / 9 + (r() - 0.5) * 0.12, 0.18, z + (r() - 0.5) * 0.12]); continue; }
    for (let k = 0; k < 5; k++) { const x = -2.2 + (k * 4.4) / 4, s = (0.14 + r() * 0.09) * 1.7; (i === v % 3 ? tall : leaves).push(xf(rock(r, 1, { detail: 0, cuts: 0, rough: 0.18 }), { s: [s, s * (i === v % 3 ? 2.6 : 0.85), s], p: [x, 0.24 + s * 0.4, z + (r() - 0.5) * 0.12] })); }
  }
  if (!d) out.push(...vegetables(r, low, high, (['spire', 'bough', 'umbrella'] as const)[v % 3]!, ['#4a5c30', '#5f7340', '#6f7c44']));
  else out.push(part(join(...leaves), { c: (f) => (f.g % 3 ? '#5a6a38' : '#6d7a42'), v: 0.12, top: 0.2, surf: 'leaf' }), part(join(...tall), { c: (f) => (f.g % 4 ? '#4d5f34' : ['#8b5f3a', '#8a3f38', '#9a8a48'][v % 3]!), v: 0.12, top: 0.2, surf: 'leaf' }));
  if (!d) out.push(part(join(...[-1, 1].flatMap((s) => [xf(block(5.4, 0.2, 0.09, { y0: 0 }), { p: [0, 0, s * 1.55] }), xf(block(0.09, 0.2, 3.1, { y0: 0 }), { p: [s * 2.68, 0, 0] })])), plank));
  return out;
}

export function bench(_v: number, _d: Detail): Prop {
  return [part(join(xf(block(1.8, 0.08, 0.42), { p: [0, 0.48, 0], r: [0, 0, 0.012] }), ...[-0.65, 0.65].map((x) => xf(block(0.14, 0.5, 0.36, { y0: -0.05 }), { p: [x, 0, 0] }))), plank)];
}

/** Dry stone, two sheep high. */
export function lowWall(v: number, d: Detail): Prop {
  const r = mulberry32(v + 31), out: Poly[] = [xf(block(4.02, 0.98, 0.5, { y0: -0.35, tz: 0.8 }), {})];
  if (!d) for (let i = 0; i < 8; i++) out.push(xf(rock(r, 0.27, { detail: 1, cuts: 4, squash: [1.05, 0.62, 0.8] }), { p: [-1.75 + i * 0.5, 0.68 + r() * 0.05, (r() - 0.5) * 0.1], r: [0, r() * 3, 0] }));
  else out.push(xf(block(4.0, 0.22, 0.36), { p: [0, 0.7, 0] }));
  return [part(join(...out), { ...stone(1, '#7a7364', '#5d574c'), surf: 'stone' })];
}

// ── By the water. y = 0 is the deck. ────────────────────────────────────────────

/** Five metres of jetty, on posts that go down as far as the water does. */
export function jetty(v: number, d: Detail): Prop {
  const r = mulberry32(v + 3), n = d ? 3 : 11, boards: Poly[] = [];
  for (let i = 0; i < n; i++) boards.push(xf(block(2.5 + (r() - 0.5) * 0.16, 0.09, 5 / n - 0.03, {}), { p: [(r() - 0.5) * 0.05, -0.05 + (r() - 0.5) * 0.02, -2.5 + ((i + 0.5) * 5) / n], r: [0, (r() - 0.5) * 0.02, 0] }));
  const out: Prop = [part(join(...boards), { ...plank, c: (f) => (f.g % 5 ? '#6a5a48' : '#594a3a') })];
  const posts = join(...[-1, 1].flatMap((s) => [-1.7, 1.7].map((z) => xf(loft([{ y: -5.5, r: 0.15 }, { y: s > 0 && z > 0 && v === 1 ? 0.95 : 0.35, r: 0.13 }], { n: d ? 5 : 8 }), { p: [s * 1.22, 0, z], r: [0, 0, s * 0.015] }))), ...[-1.7, 1.7].map((z) => xf(block(2.7, 0.18, 0.18), { p: [0, -0.2, z] })), ...[-1, 1].map((s) => xf(block(0.14, 0.16, 5), { p: [s * 0.95, -0.17, 0] })));
  out.push(part(posts, { ...timber, c: (f) => (f.y < -0.8 ? '#2d2a22' : PAL.woodDark) }));
  if (!d && v === 1) out.push(part(join(...[0, 1, 2].map((i) => loft([{ y: 0.42 + i * 0.07, r: 0.2 }, { y: 0.48 + i * 0.07, r: 0.21 }], { n: 9 }))), { c: PAL.creamShade, surf: 'cloth' }));
  return out;
}

/** A piece of road over water: 2.5 metres long, 5 wide, trestles below and rails at the sides. */
export function bridge(v: number, d: Detail): Prop {
  const n = d ? 2 : 6, r = mulberry32(v + 8);
  const out: Prop = [part(join(...Array.from({ length: n }, (_, i) => xf(block(5.1 + (r() - 0.5) * 0.14, 0.13, 2.5 / n + (d ? 0 : -0.03)), { p: [0, -0.07, -1.25 + ((i + 0.5) * 2.5) / n] }))), { ...plank, c: (f) => (f.g % 4 ? '#6a5843' : '#5a4938') })];
  const frame = [...[-1, 1].flatMap((s) => [xf(block(0.26, 0.34, 2.54), { p: [s * 2.1, -0.32, 0] }), xf(block(0.13, 0.12, 2.54), { p: [s * 2.4, 0.95, 0] }), xf(block(0.1, 0.09, 2.54), { p: [s * 2.4, 0.5, 0] }), xf(block(0.17, 1.15, 0.17, { y0: -0.1 }), { p: [s * 2.4, 0, 0] }), xf(loft([{ y: -5.5, r: 0.2 }, { y: -0.3, r: 0.17 }], { n: d ? 5 : 8 }), { p: [s * 1.9, 0, 0], r: [0, 0, s * 0.05] })]), xf(block(4.6, 0.24, 0.24), { p: [0, -0.55, 0] })];
  if (!d) frame.push(...[-1, 1].map((s) => xf(block(0.14, 3.2, 0.12), { p: [s * 0.8, -1.7, 0], r: [0, 0, s * 0.9] })));
  out.push(part(join(...frame), timber));
  return out;
}

/** Four metres of quay, its face (+z) towards the water: big blocks, a kerb, an iron ring now and then. */
export function quay(v: number, d: Detail): Prop {
  const out: Prop = [part(xf(block(4.06, 6, 5.4, { y0: -6 }), { p: [0, -0.02, -2.2] }), { ...stone(6, '#7d7666', '#5c564b'), fade: [-2.4, -0.4, 0.55] }), part(xf(block(4.06, 0.24, 0.62, d ? {} : { bev: 0.05 }), { p: [0, 0.08, 0.34] }), { ...stone(9, '#8a8272', '#6c6558') })];
  if (d) return out;
  const r = mulberry32(v + 17);
  out.push(part(join(...Array.from({ length: 6 }, (_, i) => xf(block(0.9 + r() * 0.5, 0.5, 0.14, { bev: 0.03 }), { p: [-1.5 + (i % 3) * 1.5 + (r() - 0.5) * 0.3, -0.55 - Math.floor(i / 3) * 0.62, 0.5] }))), stone(9, '#857d6d', '#665f53')));
  if (v === 0) out.push(part(join(xf(loft([{ y: 0, r: 0.2 }, { y: 0.34, r: 0.15 }, { y: 0.42, r: 0.24 }, { y: 0.5, r: 0.2 }], { n: 9 }), { p: [1.2, 0.18, 0.2] })), iron), part(rope([[1.2, 0.5, 0.2], [1.5, 0.2, 0.7], [1.7, -0.5, 1.2]], 0.035), { c: PAL.creamShade }));
  else out.push(part(join(...[0, 1, 2, 3, 4, 5].map((i) => { const a = i * 1.047; return tube([[-0.9 + Math.sin(a) * 0.16, -0.5 + Math.cos(a) * 0.16, 0.6], [-0.9 + Math.sin(a + 1.05) * 0.16, -0.5 + Math.cos(a + 1.05) * 0.16, 0.6]], [0.026, 0.026], 4); })), iron));
  return out;
}

/** A treadwheel crane, as harbours have had since there were harbours. */
export function crane(_v: number, d: Detail): Prop {
  const out: Prop = [part(join(block(2.2, 0.3, 2.2, { y0: 0 }), loft([{ y: 0.2, r: 0.42 }, { y: 4.6, r: 0.3 }], { n: d ? 6 : 10 })), timber)];
  out.push(part(join(xf(block(0.3, 0.34, 6.4), { p: [0, 5.4, 1.4], r: [-0.42, 0, 0] }), tube([[0, 2.4, 0.2], [0, 5.6, 2.4]], [0.13, 0.12], 6), xf(block(0.5, 0.5, 0.5), { p: [0, 4.6, 0] })), timber));
  out.push(part(rope([[0, 6.55, 4.1], [0, 1.4, 4.1]], 0.035), { c: PAL.creamShade }), part(xf(block(0.95, 0.8, 0.95, { bev: 0.04 }), { p: [0, 1.0, 4.1], r: [0, 0.4, 0] }), plank));
  if (!d) out.push(part(join(...[-0.32, 0.32].flatMap((x) => Array.from({ length: 12 }, (_, i) => { const a = (i / 12) * 6.283; return xf(block(0.09, 0.62, 0.12), { p: [x + 0.95, 1.7 + Math.cos(a) * 1.15, Math.sin(a) * 1.15], r: [a, 0, 0] }); })), ...Array.from({ length: 6 }, (_, i) => xf(block(0.7, 2.3, 0.07), { p: [0.95, 1.7, 0], r: [(i / 6) * 3.1416, 0, 0] }))), plank));
  return out;
}

const HULL = (l: number, w: number, h: number): Poly => {
  const rings = [-1, -0.8, -0.45, 0, 0.45, 0.78, 1].map((t) => ({ t, w: w * Math.sqrt(Math.max(0.02, 1 - Math.abs(t) ** 2.6)), low: h * (0.12 + 0.55 * Math.abs(t) ** 3), up: h * (1 + 0.35 * t * t + (t < 0 ? 0.25 * t * t : 0.1 * t)) }));
  return warp(xf(loft(rings.map((r) => ({ y: r.t * l, rx: Math.max(0.03, r.w), rz: 1, sq: 0.35 })), { n: 12 }), { r: [Math.PI / 2, 0, 0] }), (x, y, z) => { const t = Math.max(-1, Math.min(1, z / l)), i = Math.min(rings.length - 2, Math.max(0, rings.findIndex((r, k) => k + 1 < rings.length && rings[k + 1]!.t >= t))), a = rings[i]!, b = rings[i + 1]!, q = (t - a.t) / (b.t - a.t), low = a.low + (b.low - a.low) * q, up = a.up + (b.up - a.up) * q; return [x, y > 0 ? up * Math.min(1, y * 1.2) : low * (1 + y), z]; });
};
/** A fishing smack, sail furled: afloat with y = 0 at the water. */
export function boat(v: number, d: Detail): Prop {
  const out: Prop = [part(xf(HULL(4.6, 1.5, 1.15), { p: [0, -0.35, 0] }), { c: (f) => (f.y > 0.72 ? ['#6a4a34', '#4d5a55', '#5f3a34'][v]! : '#4a3a2c'), v: 0.07, surf: 'timber' }), part(xf(block(2.2, 0.08, 6.6, { tx: 1 }), { p: [0, 0.5, -0.1] }), plank)];
  out.push(part(join(loft([{ y: 0.2, r: 0.13 }, { y: 7.4, r: 0.07 }], { n: d ? 5 : 8 }), xf(loft([{ y: -2.7, r: 0.06 }, { y: 2.7, r: 0.05 }], { n: 6 }), { r: [Math.PI / 2 - 0.06, 0, 0], p: [0, 1.95, -1.9] }), xf(loft([{ y: 0, r: 0.07 }, { y: 2.4, r: 0.04 }], { n: 6 }), { r: [1.25, 0, 0], p: [0, 1.0, 4.1] })), timber));
  out.push(part(xf(warp(loft([{ y: -2.5, r: 0.1 }, { y: -1.4, r: 0.23 }, { y: 0.4, r: 0.26 }, { y: 1.9, r: 0.18 }, { y: 2.5, r: 0.06 }], { n: d ? 6 : 9 }), (x, y, z) => [x + 0.04 * Math.sin(y * 5), y, z]), { r: [Math.PI / 2 - 0.06, 0, 0], p: [0, 2.2, -1.9] }), { c: ['#9a8c70', '#7d3b34', '#8b8168'][v]!, v: 0.08, surf: 'cloth' }));
  if (d) return out;
  const top: V3 = [0, 7.2, 0];
  out.push(part(join(rope([top, [0, 1.55, 5.9]], 0.02), rope([top, [1.35, 0.95, -0.8]], 0.02), rope([top, [-1.35, 0.95, -0.8]], 0.02), rope([top, [0, 1.7, -4.3]], 0.02)), { c: '#5b5040', surf: 'none' }), part(join(xf(block(1.3, 0.7, 1.3, { bev: 0.05 }), { p: [0, 0.85, -2.7] }), xf(block(0.9, 0.5, 0.7, { bev: 0.04 }), { p: [0.2, 0.76, 1.6], r: [0, 0.3, 0] })), plank));
  return out;
}
