import { mulberry32 } from '@frontier/shared';
import { block, join, loft, rock, tube, xf, type Paint, type Poly, type V3 } from '../../../materials/geo/index.ts';
import { THATCH, gableEnd, gableRoof, house, iron, lit, moved, plank, stone, timber, type Detail } from '../carpentry.ts';
import { PAL } from '../palette.ts';
import { part, type Prop } from '../prop.ts';

/**
 * Houses as they stood in a market town and in the villages round it: narrow and deep with the gable to the street and every
 * storey a little further out than the one below; and on the land a low roof of straw over people, cattle and corn.
 */
const RUBBLE: Paint = { ...stone(2.6, '#7f786a', '#686153'), surf: 'brick' };
const DARK: Paint = { c: '#17130f', v: 0.02, surf: 'none' };
/** Eight of them, so that no two stand beside each other alike: two storeys or three, daub or stone below, a plain door, and one of them with a counter let down into the street, for the market place. 4.8 by 8.6. */
export function gableHouse(v: number, d: Detail): Prop {
  const r = mulberry32(v * 31 + 5), three = v % 3 === 1, wall = (three ? 7.1 : 4.7) + (v % 2) * 0.35, right = v % 2 ? 1 : -1, shop = v === 5, below = v % 3 !== 0, roof = v % 5 === 2 ? { kind: 'thatch', color: THATCH } as const : { kind: v % 4 === 1 ? 'slate' : 'shingle', color: ['#4f3a2e', '#4a4540', '#5a4030', '#463a33'][v % 4]! } as const;
  const out = house({
    w: 4.8, d: 8.6, wall, rise: 3.1 + (v % 3) * 0.35, floor: 2.7, jetty: 0.34, gableFront: true, footing: 0.4, plaster: ['#978c74', '#877a62', '#a0957d', '#7c725e'][v % 4]!, shutter: v % 3 === 2 ? null : [PAL.crimson, PAL.moss, PAL.leatherDark][v % 3]!,
    roof: { ...roof, over: 0.32, ends: 0.42 }, doorX: right * 1.45, doorW: 1.05, doorH: 2.1, windows: [...(shop ? [] : [[-right * 0.9, 1.6]] as const), [-1.15, 3.9], [0.95, 3.9], ...(three ? ([[-0.55, 6.2], [0.75, 6.2]] as const) : [])], side: [[-1.8, 3.9], [1.6, 3.9]], chimney: [-right * 1.5, -2.2, wall + 3.6],
  }, d);
  // Below of field stone, because of the damp and the carts.
  if (below) out.push(part(join(...[-1, 1].flatMap((s) => [xf(block(0.1, 2.25, 8.4, { y0: 0 }), { p: [s * 2.29, 0, 0] })]), xf(block(4.5, 2.25, 0.1, { y0: 0 }), { p: [0, 0, -4.18] }), ...(d ? [] : [-1, 1].map((s) => xf(block(0.46, 2.3, 0.4, { y0: 0, bev: 0.04 }), { p: [s * 2.12, 0, 4.1] })))), RUBBLE));
  if (shop) {
    const x = -right * 0.75, z = 4.17; out.push(part(xf(block(1.75, 1.05, 0.12), { p: [x, 1.52, z] }), DARK));
    if (!d) out.push(part(join(xf(block(1.8, 0.07, 0.62), { p: [x, 0.98, z + 0.33], r: [0.07, 0, 0] }), xf(block(1.8, 0.06, 0.8), { p: [x, 2.22, z + 0.42], r: [0.5, 0, 0] }), ...[-0.8, 0.8].map((q) => tube([[x + q, 0.35, z + 0.05], [x + q, 0.95, z + 0.55]], [0.03, 0.03], 4))), plank));
    // What is for sale lies on it.
    if (!d) out.push(part(join(...Array.from({ length: 7 }, (_, i) => xf(rock(r, 0.09 + r() * 0.05, { detail: 1, cuts: 0, rough: 0.08 }), { p: [x - 0.7 + i * 0.23, 1.08, z + 0.3 + (i % 2) * 0.12] }))), { c: ['#8f7a4e', '#7a4a38', '#6d7450', '#8a8272'][v % 4]!, v: 0.18, surf: 'none' }));
  }
  if (!d) {
    // The ends of the beams that carry the upper floor out over the street, and a lantern under them on every other one.
    out.push(part(join(...[-1.9, -1.15, -0.4, 0.4, 1.15, 1.9].map((x) => xf(block(0.17, 0.2, 0.7), { p: [x, 2.6, 4.28] })), ...[-1, 1].map((s) => xf(block(0.15, 0.7, 0.15), { p: [s * 2.05, 2.28, 4.3], r: [0.72, 0, 0] }))), timber));
    if (v % 2) out.push(part(xf(loft([{ y: -0.14, r: 0.08 }, { y: 0.12, r: 0.11 }], { n: 6 }), { p: [right * 0.65, 2.2, 4.55] }), { ...lit, glow: 0.9 }), part(join(xf(loft([{ y: 0.12, r: 0.15 }, { y: 0.26, r: 0.02 }], { n: 6 }), { p: [right * 0.65, 2.2, 4.55] }), tube([[right * 0.65, 2.46, 4.55], [right * 0.65, 2.6, 4.45]], [0.015, 0.015], 3)), iron));
  }
  return out;
}

/** Cow below, hay above, and a roof that has forgotten where the wall begins. 6.4 by 4.2. */
export function byre(v: number, d: Detail): Prop {
  const w = 6.4, z = 4.2, eave = 1.95, out: Prop = [part(join(xf(block(w - 0.4, 2, 0.32, { y0: -0.4 }), { p: [0, 0, -z / 2 + 0.3] }), ...[-1, 1].map((s) => xf(block(0.32, 2.3, z - 0.5, { y0: -0.4 }), { p: [s * (w / 2 - 0.36), 0, 0] })), xf(block(w * 0.4, 2.3, 0.3, { y0: -0.4 }), { p: [(v % 2 ? 1 : -1) * w * 0.27, 0, z / 2 - 0.32] })), v % 3 === 0 ? RUBBLE : { c: ['#8a7d66', '#7f735c'][v % 2]!, v: 0.06, fade: [0, 1.6, 0.55], surf: 'plaster' })];
  out.push(part(xf(block(w * 0.5, 1.9, 0.1, { y0: 0 }), { p: [(v % 2 ? -1 : 1) * w * 0.2, 0, z / 2 - 0.7] }), DARK), part(xf(gableEnd(w - 0.5, z - 0.3, eave, 2.3), {}), { c: '#6b5a45', v: 0.08, surf: 'timber' }), ...gableRoof({ len: w - 0.4, span: z, eave, rise: 2.45, over: 0.62, ends: 0.35, kind: 'thatch', color: THATCH }, d));
  out.push(part(join(...[-0.46, -0.05, 0.46].map((x) => xf(block(0.18, 2.2, 0.18, { y0: 0 }), { p: [x * w, 0, z / 2 - 0.12] })), xf(block(w - 0.2, 0.2, 0.2), { p: [0, eave - 0.05, z / 2 - 0.12] })), timber));
  if (d) return out;
  const gx = (v % 2 ? -1 : 1) * w * 0.2; out.push(part(join(...[0.45, 0.85].map((y) => xf(block(w * 0.44, 0.1, 0.06), { p: [gx, y, z / 2 - 0.14], r: [0, 0, 0.02] }))), plank), part(xf(rock(mulberry32(v + 3), 0.55, { detail: 1, cuts: 0, rough: 0.2, squash: [1.4, 0.5, 0.8] }), { p: [gx * 0.7, 0.1, z / 2 + 0.25] }), { c: '#94804f', v: 0.12, surf: 'thatch' }));
  return out;
}

/** A tenth of everything goes in here: stone up to the eaves, buttresses, one great door. 14 by 7.4. */
export function titheBarn(_v: number, d: Detail): Prop {
  const W = 14, D = 7.4, eave = 3.5, out: Prop = [part(block(W, eave + 0.5, D, { y0: -0.5 }), { ...RUBBLE, fade: [0, 2.2, 0.66] }), part(gableEnd(W - 0.1, D, eave, 4.5), RUBBLE), ...gableRoof({ len: W, span: D, eave, rise: 4.6, over: 0.6, ends: 0.35, kind: 'thatch', color: THATCH }, d)];
  out.push(part(join(...[-6.6, -3.4, 3.4, 6.6].flatMap((x) => [-1, 1].map((s) => xf(block(0.7, 3.1, 0.75, { y0: -0.4, tz: 0.5 }), { p: [x, 0, s * (D / 2 + 0.25)] })))), RUBBLE));
  // The porch, high enough for a loaded wagon, and no deeper than what one bumps into; its doors stand open against its walls.
  out.push(part(join(...[-1, 1].map((s) => xf(block(0.5, 4, 1.15, { y0: -0.4 }), { p: [s * 2.05, 0, D / 2 + 0.56] }))), RUBBLE), part(xf(block(3.4, 3.7, 0.1, { y0: 0 }), { p: [0, 0, D / 2 + 0.08] }), DARK), part(xf(block(3.7, 0.62, 0.2, { y0: 3.12 }), { p: [0, 0, D / 2 + 0.86] }), timber), ...moved(gableRoof({ len: 2.1, span: 4.4, eave: 3.6, rise: 2.1, over: 0.4, ends: 0.25, kind: 'thatch', color: THATCH }, 1), { r: [0, Math.PI / 2, 0], p: [0, 0, D / 2 + 0.12] }), part(xf(gableEnd(1.8, 4.4, 3.6, 2.0), { r: [0, Math.PI / 2, 0], p: [0, 0, D / 2 + 0.12] }), { c: '#5d4a38', v: 0.08, surf: 'timber' }));
  if (!d) out.push(part(join(...[-1, 1].map((s) => xf(block(1.5, 3.4, 0.12, { y0: 0.1 }), { p: [s * 1.68, 0, D / 2 + 0.36], r: [0, s * 1.44, 0] }))), plank), part(join(...[-5, 5].flatMap((x) => [-1, 1].map((s) => xf(block(0.16, 1.1, 0.08), { p: [x, 2.1, s * (D / 2 + 0.02)] })))), DARK));
  return out;
}

/** What everybody trusts more than each other: the town's own scales, and a table for the money. */
export const scales = (): Prop => [part(join(xf(block(1.6, 0.1, 0.7), { p: [-2.5, 0.8, 0] }), ...[-0.65, 0.65].map((x) => xf(block(0.1, 0.8, 0.6, { y0: 0 }), { p: [-2.5 + x, 0, 0] })), xf(block(0.12, 2, 0.12, { y0: 0 }), { p: [2.5, 0, 0] }), xf(block(1.3, 0.1, 0.1), { p: [2.5, 1.95, 0], r: [0, 0, 0.09] })), plank), part(join(...[-0.55, 0.55].flatMap((x) => [xf(loft([{ y: 0, r: 0.05 }, { y: 0.06, r: 0.26 }], { n: 8 }), { p: [2.5 + x, 1.15 + x * 0.09, 0] }), tube([[2.5 + x, 1.95 + x * 0.09, 0], [2.5 + x, 1.2 + x * 0.09, 0]], [0.012, 0.012], 3)])), iron)];
/** The town hall: a room on stone piers, and under it the scales and whoever comes in out of the rain. One walks through. 8.4 by 5.6. */
export function tolbooth(_v: number, d: Detail, /** Something greater stands on its roof than the little bell. */ bare = false): Prop {
  const w = 8.4, z = 5.6, up = 3.05, eave = 6.1, out: Prop = [], pier = (x: number, q: number, l: number): Poly => xf(block(0.62, up + 0.4, l, { y0: -0.4, bev: d ? 0 : 0.03 }), { p: [x, 0, q] });
  out.push(part(join(...[-1, 1].flatMap((s) => [pier(s * 3.85, 0, 5.4)]), ...[-1.3, 1.3].flatMap((x) => [-1, 1].map((q) => pier(x, q * 2.45, 0.62)))), { ...RUBBLE, c: (f) => (f.g % 3 ? '#8b8373' : '#787060') }));
  out.push(part(block(w + 0.3, 0.34, z + 0.5, { y0: up }), timber), part(block(w + 0.1, eave - up - 0.3, z + 0.3, { y0: up + 0.3 }), { c: '#978c74', v: 0.04, fade: [up, up + 1.4, 0.72], surf: 'plaster' }), part(gableEnd(w + 0.05, z + 0.3, eave, 3.2), { c: '#8d826b', v: 0.05, surf: 'plaster' }), ...gableRoof({ len: w + 0.1, span: z + 0.3, eave, rise: 3.3, over: 0.4, ends: 0.35, kind: 'slate', color: '#4c443d' }, d));
  const beams: Poly[] = []; for (const s of [-1, 1]) { for (const x of [-4.1, -2.05, 0, 2.05, 4.1]) beams.push(xf(block(0.2, 2.8, 0.16, { y0: up + 0.3 }), { p: [x, 0, s * (z / 2 + 0.16)] })); if (!d) for (const x of [-3.1, -1, 1, 3.1]) beams.push(xf(block(0.14, 1.5, 0.12), { p: [x, up + 0.95, s * (z / 2 + 0.17)], r: [0, 0, x > 0 ? 0.62 : -0.62] })); beams.push(xf(block(w + 0.2, 0.2, 0.18), { p: [0, eave - 0.1, s * (z / 2 + 0.16)] })); }
  out.push(part(join(...beams), timber), part(join(...[-1, 1].flatMap((s) => [-3.05, -1.02, 1.02, 3.05].map((x) => xf(block(0.8, 0.95, 0.1), { p: [x, up + 1.75, s * (z / 2 + 0.17)] })))), lit));
  // A bell for fires, markets and the evening.
  if (!bare) out.push(part(join(...[-1, 1].flatMap((x) => [-1, 1].map((q) => xf(block(0.14, 1.3, 0.14, { y0: 9.1 }), { p: [x * 0.5, 0, q * 0.5] })))), timber), part(loft([{ y: 10.3, r: 0.95 }, { y: 11.7, r: 0.03 }], { n: 4, phase: Math.PI / 4 }), { c: '#4c443d', surf: 'slate' }), part(xf(loft([{ y: 0, r: 0.3 }, { y: 0.12, r: 0.24 }, { y: 0.4, r: 0.14 }, { y: 0.45, r: 0.02 }], { n: 8 }), { p: [0, 9.7, 0] }), { c: PAL.brass, surf: 'metal' }));
  if (!d) out.push(...scales());
  return out;
}

// ── What stands on a green and in a yard ────────────────────────────────────────

/** Steps on which one hears the news, sells eggs, and is married if the priest is late. */
export function marketCross(_v: number, d: Detail): Prop {
  const n = 8, at = (y: number, h: number, r: number): Poly => loft([{ y, r }, { y: y + h - 0.03, r: r * 0.985 }, { y: y + h, r: r * 0.96 }], { n }); const S: Paint = { ...stone(9, '#8b8475', '#776f61'), fade: [-9, -8, 1], surf: 'stone' };
  return [part(join(at(-0.2, 0.42, 1.85), at(0.2, 0.24, 1.4), at(0.42, 0.24, 0.98), xf(block(0.72, 0.6, 0.72, { y0: 0.64, bev: d ? 0 : 0.05 }), {}), loft([{ y: 1.2, r: 0.2 }, { y: 4.1, r: 0.13 }], { n: 8 }), xf(block(0.44, 0.22, 0.44, { bev: 0.03 }), { p: [0, 4.15, 0] })), S), part(join(xf(block(0.18, 1.05, 0.18, { y0: 4.25 }), {}), xf(block(0.72, 0.18, 0.18), { p: [0, 4.86, 0] })), S)];
}
export function stocks(_v: number, _d: Detail): Prop { return [part(join(...[-1, 1].map((s) => xf(block(0.18, 1.35, 0.18, { y0: -0.2 }), { p: [s * 1.02, 0, 0] })), xf(block(2.1, 0.24, 0.12, { bev: 0.02 }), { p: [0, 0.52, 0] }), xf(block(2.1, 0.24, 0.12, { bev: 0.02 }), { p: [0, 0.8, 0], r: [0, 0, 0.03] }), xf(block(1.5, 0.1, 0.34), { p: [0, 0.44, -0.75] }), ...[-0.6, 0.6].map((x) => xf(block(0.1, 0.45, 0.3, { y0: -0.05 }), { p: [x, 0, -0.75] }))), timber), part(join(...[-0.62, -0.25, 0.25, 0.62].map((x) => xf(loft([{ y: -0.07, r: 0.085 }, { y: 0.07, r: 0.085 }], { n: 8 }), { r: [Math.PI / 2, 0, 0], p: [x, 0.665, 0] }))), DARK)]; }
/** One for everybody: whoever has lit it bakes first. */
export function breadOven(_v: number, d: Detail): Prop {
  return [part(join(xf(block(2.3, 0.85, 2.1, { y0: -0.3, bev: d ? 0 : 0.05 }), {}), xf(loft([{ y: 0, r: 1 }, { y: 0.45, r: 0.98 }, { y: 0.85, r: 0.72 }, { y: 1.05, r: 0.3 }, { y: 1.1, r: 0.05 }], { n: d ? 7 : 12 }), { p: [0, 0.5, -0.1] })), { c: '#8b7a62', v: 0.07, fade: [0.2, 1.4, 0.75], surf: 'plaster' }), part(xf(block(0.72, 0.55, 0.2), { p: [0, 0.85, 0.9] }), DARK), part(xf(block(0.5, 0.2, 0.05), { p: [0, 0.68, 0.99] }), { c: '#ff8a35', glow: 0.7, surf: 'none' }), part(join(...[-1, 1].flatMap((x) => [-1, 1].map((z) => xf(block(0.13, 2.4, 0.13, { y0: -0.2 }), { p: [x * 1.3, 0, z * 1.25] })))), timber), ...gableRoof({ len: 2.6, span: 2.5, eave: 2.15, rise: 0.95, over: 0.3, ends: 0.2, kind: 'shingle', color: '#54443a' }, 1), part(join(...[0, 1, 2].map((i) => tube([[1.5, 0.05, -0.4 + i * 0.25], [1.42, 1.9, 0.2 + i * 0.1]], [0.025, 0.02], 4))), plank)];
}
/** A pole over the door with a bush on it: here somebody has brewed. */
export function alePole(_v: number, d: Detail): Prop { const r = mulberry32(4); return [part(join(xf(block(0.14, 3.6, 0.14, { y0: -0.3 }), {}), xf(block(1.5, 0.09, 0.09), { p: [0.6, 3.1, 0], r: [0, 0, 0.12] })), timber), part(join(...Array.from({ length: d ? 2 : 7 }, () => xf(rock(r, 0.24, { detail: 1, cuts: 0, rough: 0.25 }), { p: [1.2 + (r() - 0.5) * 0.34, 2.86 + (r() - 0.5) * 0.4, (r() - 0.5) * 0.34] }))), { c: '#56653a', v: 0.16, surf: 'leaf' })]; }
export function dungHeap(v: number, d: Detail): Prop { const r = mulberry32(v + 21); return [part(join(xf(rock(r, 1.25, { detail: d ? 1 : 2, cuts: 0, rough: 0.12, squash: [1.15, 0.5, 0.95] }), { p: [0, 0.12, 0] }), xf(rock(r, 0.7, { detail: 1, cuts: 0, rough: 0.16, squash: [1, 0.6, 1] }), { p: [0.8, 0.1, 0.4] })), { c: (f) => (f.g % 5 ? '#43352a' : '#55452f'), v: 0.12, top: 0.06, surf: 'mud' }), ...(d ? [] : [part(join(...Array.from({ length: 12 }, () => { const a = r() * 6.28, q = r() * 1.05; return xf(block(0.34, 0.03, 0.03), { p: [Math.sin(a) * q, 0.68 - q * 0.36, Math.cos(a) * q], r: [r() * 0.5, a, r() * 0.6] }); })), { c: '#a08a56', surf: 'none' }), part(tube([[0.3, 0.45, 0.1], [0.75, 1.75, 0.35]], [0.022, 0.02], 4), plank)])]; }
/** Hazel woven round stakes. Three metres; somebody mends it every spring. */
export function wattle(v: number, d: Detail): Prop {
  const r = mulberry32(v + 9), n = d ? 2 : 5, bands: Poly[] = [], stakes: Poly[] = []; for (let i = 0; i <= n; i++) { const x = -1.5 + (3 * i) / n; stakes.push(tube([[x, -0.25, 0], [x + (r() - 0.5) * 0.06, 1.12 + r() * 0.16, 0]], [0.036, 0.024], d ? 3 : 4)); }
  // Every rod goes before one stake and behind the next.
  if (d) bands.push(xf(block(3.02, 0.9, 0.07, { y0: 0.08 }), {})); else for (let k = 0; k < 5; k++) bands.push(xf(tube(Array.from({ length: n + 1 }, (_, i): V3 => [-1.52 + (3.04 * i) / n, 0.18 + k * 0.185 + (r() - 0.5) * 0.03, ((i + k) % 2 ? 1 : -1) * 0.045]), Array.from({ length: n + 1 }, () => 0.062), 4), {}));
  return [part(join(...stakes), timber), part(join(...bands), { c: (f) => (f.g % 5 ? '#6f5b40' : '#5c4a34'), v: 0.13, surf: 'timber' })];
}
/** A pond of an irregular shape, four metres either way. On the low side a bank holds the water, as somebody's grandfather has thrown it up. */
export function pond(v: number, d: Detail): Prop {
  const r = mulberry32(v + 14), n = 22, ring = (k: number, y: number): V3[] => Array.from({ length: n }, (_, i): V3 => { const a = (i / n) * Math.PI * 2, q = k * (3.9 + 0.75 * Math.sin(a * 2 + v) + 0.4 * Math.sin(a * 3 + 1.3)); return [Math.sin(a) * q * 1.12, y, Math.cos(a) * q * 0.86]; });
  const disc = (l: readonly V3[], m: V3): Poly => { const p: number[] = [...m], f: number[] = [], g: number[] = []; for (const q of l) p.push(...q); for (let i = 0; i < n; i++) { f.push(0, 1 + i, 1 + ((i + 1) % n)); g.push(0); } return { p, f, g }; };
  const band = (a: readonly V3[], b: readonly V3[]): Poly => { const p: number[] = [], f: number[] = [], g: number[] = []; for (const q of [...a, ...b]) p.push(...q); for (let i = 0; i < n; i++) { const k = (i + 1) % n; f.push(i, n + i, n + k, i, n + k, k); g.push(i, i); } return { p, f, g }; };
  const out: Prop = [part(disc(ring(0.86, 0.075), [0, 0.075, 0]), { c: '#3b4a45', v: 0, surf: 'ice' }), part(band(ring(0.84, 0.085), ring(1.02, 0.11)), { c: '#4a3c2e', v: 0.08, surf: 'mud' }), part(join(band(ring(1.02, 0.11), ring(1.14, 0.05)), band(ring(1.14, 0.05), ring(1.42, -0.95))), { c: '#5d5038', v: 0.08, top: 0.1, surf: 'earth' })];
  out.push(part(join(...Array.from({ length: d ? 6 : 15 }, (_, i) => { const a = r() * 6.28, q = 3.95 + 0.75 * Math.sin(a * 2 + v) + 0.4 * Math.sin(a * 3 + 1.3), s = 0.16 + r() * 0.24; return xf(rock(r, s, { detail: 1, cuts: 3, squash: [1.3, 0.6, 1] }), { p: [Math.sin(a) * q * 1.1, 0.06, Math.cos(a) * q * 0.86], r: [0, i, 0] }); })), { ...stone(9, '#7f7869', '#696253'), fade: [-9, -8, 1], surf: 'stone' }));
  return out;
}
export { iron };
