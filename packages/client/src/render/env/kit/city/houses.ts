import { mulberry32 } from '@frontier/shared';
import { block, cloth, join, loft, tube, xf, type Poly, type V3 } from '../../../materials/geo/index.ts';
import { chimney, door, gableEnd, gableRoof, hollow, house, iron, lit, moved, openDoor, pennant, plank, PLASTER, PLASTER_WARM, stone, THATCH, timber, windowAt, type Detail } from '../carpentry.ts';
import { PAL } from '../palette.ts';
import { part, type Prop } from '../prop.ts';

/** The buildings only a settlement of the continent has. Fronts are +z, bodies stay inside CITY_FOOTPRINTS. */

/** Three floors, a bay over the door, and a roof with a window in it: somebody here has done well. */
export function fineHouse(v: number, d: Detail, open = false): Prop {
  const top = [7.4, 8.3, 7.0][v]!, x = v === 1 ? 1.05 : -0.95;
  const out = house({
    w: 5.2, d: 5.2, wall: top, rise: [3.5, 3.0, 3.9][v]!, floor: 3.05, jetty: 0.26, gableFront: v !== 1, footing: 0.85, plaster: ['#a89b80', '#8e7d62', '#97947a'][v]!, shutter: [PAL.teal, PAL.crimson, PAL.moss][v]!,
    roof: { kind: 'shingle', color: ['#33474b', '#583a37', '#3c4a48'][v]!, over: 0.34, ends: 0.42 },
    doorX: x, doorW: 1.45, doorH: 2.6, windows: [[-x, 1.95], [-1.3, 4.3], [1.3, 4.3], [-1.3, 6.4], [1.3, 6.4], ...(v === 1 ? [] : [[0, top + 1.2] as const])], side: [[-1.1, 4.3], [1.1, 4.3], [0, 6.4]], chimney: [v === 1 ? -1.7 : 1.75, -1.3, top + 3.6], open,
  }, d);
  // The bay: a room that looks down the street.
  const bx = -x, bay = (p: V3): V3 => [bx + p[0], p[1], 2.62 + p[2]];
  out.push(part(xf(block(1.7, 2.1, 0.9, { y0: 0 }), { p: bay([0, 3.25, 0.12]) }), { c: PLASTER_WARM, v: 0.04, surf: 'plaster' }), part(xf(block(1.95, 0.7, 1.15, { y0: 0, tx: 0.72, tz: 0.4 }), { p: bay([0, 5.35, 0.1]) }), { c: ['#33474b', '#583a37', '#3c4a48'][v]!, v: 0.07, surf: 'slate' }));
  out.push(...windowAt(1.05, 1.05, bay([0, 4.35, 0.6]), 0, d, null));
  if (!d) out.push(part(join(...[-1, 1].map((s) => xf(block(0.14, 1.0, 0.14), { p: bay([s * 0.62, 2.95, 0]), r: [0.75, 0, 0] })), xf(block(1.8, 0.14, 1.0), { p: bay([0, 3.22, 0.12]) })), timber), ...(v === 0 ? [part(xf(cloth({ w0: 0.7, w1: 0.68, len: 1.5, cols: 2, rows: 3 }), { p: [x, 4.9, 2.86] }), { c: PAL.crimson, v: 0.06, sway: (_x: number, y: number) => (4.9 - y) * 0.03, surf: 'cloth' as const })] : []));
  return out;
}

/** The watch: a stone ground floor with a cell in it, and a timber lookout on top. */
export function watchHouse(_v: number, d: Detail, open = false): Prop {
  const way = open && !d, out: Prop = [part(way ? hollow(6, 5.6, -0.35, 3.25, 0.4, [1.1, 1.5, 2.45]) : block(6, 3.6, 5.6, { y0: -0.35 }), stone(3.4, '#7b7363', '#5b554a')), part(xf(block(6.2, 0.3, 5.8), { p: [0, 3.3, 0] }), timber)];
  out.push(...moved(gableRoof({ len: 3.2, span: 5.4, eave: 3.35, rise: 1.9, kind: 'slate', color: '#3e4146', over: 0.25, ends: 0.1 }, d), { p: [1.4, 0, 0] }), part(xf(gableEnd(3.2, 5.4, 3.35, 1.9), { p: [1.4, 0, 0] }), stone(9)));
  // The lookout.
  const x = -1.45;
  out.push(part(xf(block(2.7, 5.2, 2.9, { y0: 3.3, tx: 0.94, tz: 0.94 }), { p: [x, 0, 0] }), { ...plank, c: '#5a4836' }), part(xf(block(3.5, 0.2, 3.7), { p: [x, 7.0, 0] }), timber));
  out.push(part(join(...[-1, 1].flatMap((s) => [xf(block(3.5, 0.75, 0.09, { y0: 0 }), { p: [x, 7.1, s * 1.8] }), xf(block(0.09, 0.75, 3.7, { y0: 0 }), { p: [x + s * 1.72, 7.1, 0] })])), plank));
  out.push(part(join(...[-1, 1].flatMap((sx) => [-1, 1].map((sz) => xf(block(0.18, 2.1, 0.18, { y0: 7.1 }), { p: [x + sx * 1.55, 0, sz * 1.65] })))), timber), part(xf(loft([{ y: 9.05, r: 2.95 }, { y: 9.3, r: 2.6 }, { y: 11, r: 0.1 }], { n: 4 }), { p: [x, 0, 0] }), { c: '#3e4146', v: 0.08, surf: 'slate' }));
  if (d) { out.push(part(xf(block(1.4, 2.4, 0.16, { y0: 0 }), { p: [1.1, 0, 2.82] }), { c: PAL.leatherDark })); return out; }
  out.push(...(way ? openDoor : door)(1.4, 2.4, [1.1, 0.05, 2.84]), ...windowAt(0.7, 0.7, [-1.4, 2.0, 2.84], 0, d, null), ...pennant([x, 10.6, 0], 1.8, 1.2, PAL.crimson, d));
  out.push(part(join(...[-0.22, 0, 0.22].map((q) => xf(block(0.05, 0.8, 0.05), { p: [-1.4 + q, 2.0, 2.94] }))), iron), part(xf(loft([{ y: 0, r: 0.32 }, { y: 0.32, r: 0.4 }, { y: 0.38, r: 0.1 }], { n: 9 }), { p: [x + 0.9, 7.1, 0.9] }), iron));
  return out;
}

/** Four boxes open to the yard, a hayloft over them. */
export function stables(_v: number, d: Detail, open = false): Prop {
  const way = open && !d, W = 10.2, out: Prop = [part(xf(block(W, 0.3, 6, { y0: -0.3 }), {}), stone(0.4)), part(join(xf(block(W, 2.9, 0.24, { y0: 0 }), { p: [0, 0, -2.75] }), ...[-1, 1].map((s) => xf(block(0.24, 2.9, 5.5, { y0: 0 }), { p: [(s * (W - 0.3)) / 2, 0, -0.05] }))), { ...plank, c: '#5d4b39' })];
  out.push(...gableRoof({ len: W, span: 5.7, eave: 3.0, rise: 2.2, kind: 'thatch', color: THATCH, over: 0.65, ends: 0.35 }, d), part(gableEnd(W - 0.1, 5.7, 3.0, 2.2), { ...plank, c: '#665340' }));
  out.push(part(join(...[-5, -2.5, 0, 2.5, 5].map((x) => xf(block(0.24, 3.0, 0.24, { y0: 0 }), { p: [x * 0.985, 0, 2.65] })), xf(block(W, 0.26, 0.26), { p: [0, 2.95, 2.65] }), ...(d || way ? [] : [-2.5, 0, 2.5].map((x) => xf(block(0.14, 1.7, 4.6, { y0: 0 }), { p: [x, 0, 0.1] })))), timber));
  out.push(part(join(...(way ? [-3.75, 1.25, 3.75] : [-3.75, -1.25, 1.25, 3.75]).map((x) => xf(block(2.2, 1.05, 0.1, { y0: 0.12 }), { p: [x, 0, 2.62] }))), { ...plank, c: '#6b5640' }), ...(way ? [] : [part(xf(block(W - 0.6, 2.4, 0.1, { y0: 0.1 }), { p: [0, 0, -2.55] }), { c: '#2a221c', surf: 'none' as const })]));
  if (d) return out;
  // Heads over the half doors; they always want to know who it is.
  if (!way) for (const [x, turn, c] of [[-3.7, 0.3, '#4a3428'], [1.3, -0.35, '#6b5a48'], [3.8, 0.1, '#2f2723']] as const) out.push(part(xf(join(tube([[0, 0.9, -0.7], [0, 1.5, -0.15], [0, 1.95, 0.25]], [0.27, 0.22, 0.17], 7), tube([[0, 2.0, 0.2], [0, 1.85, 0.55], [0, 1.6, 0.86]], [0.17, 0.14, 0.1], 7), ...[-1, 1].map((s) => xf(loft([{ y: 0, r: 0.05 }, { y: 0.17, r: 0.008 }], { n: 4 }), { p: [s * 0.09, 2.1, 0.14] }))), { p: [x, 0, 2.35], r: [0, turn, 0] }), { c, v: 0.05, surf: 'cloth' }));
  out.push(part(xf(loft([{ y: 0, rx: 0.9, rz: 0.34, sq: 0.6 }, { y: 0.55, rx: 1.0, rz: 0.4, sq: 0.6 }], { n: 8 }), { p: [way ? 1.25 : 0, 0, 3.05] }), plank));
  return out;
}

/** A gable to the street with a beam and a hoist, doors one can drive through. */
export function warehouse(_v: number, d: Detail, open = false): Prop {
  const out = house({ w: 10, d: 8, wall: 5, rise: 3.6, floor: 3.1, gableFront: false, footing: 1.1, plaster: '#6b5a46', shutter: PAL.brassDark, roof: { kind: 'shingle', color: '#4a4138', over: 0.4, ends: 0.35 }, doorW: 2.9, doorH: 3.0, windows: [[-3.6, 1.9], [3.6, 1.9], [-3.6, 4.2], [3.6, 4.2]], side: [[-1.6, 4.2], [1.6, 4.2]], open }, d);
  // The middle bay goes up through the roof.
  out.push(part(xf(block(3.2, 3.3, 2.2, { y0: 4.4 }), { p: [0, 0, 2.95] }), { ...plank, c: '#5d4c3a' }), ...moved([...gableRoof({ len: 2.6, span: 3.2, eave: 7.7, rise: 1.5, kind: 'slate', color: '#4a4138', over: 0.25, ends: 0.25 }, d), part(gableEnd(2.3, 3.2, 7.7, 1.5), { ...plank, c: '#5d4c3a' })], { r: [0, Math.PI / 2, 0], p: [0, 0, 2.9] }));
  out.push(part(xf(block(1.5, 1.9, 0.12, { y0: 5.0 }), { p: [0, 0, 4.08] }), { c: PAL.leatherDark, surf: 'timber' }), part(xf(block(0.22, 0.24, 2.0), { p: [0, 8.35, 4.6] }), timber));
  if (!d) out.push(part(tube([[0, 8.3, 5.35], [0, 4.2, 5.35]], [0.03, 0.03], 4), { c: PAL.creamShade }), part(xf(loft([{ y: 0, r: 0.36 }, { y: 0.5, r: 0.44 }, { y: 0.95, r: 0.3 }, { y: 1.1, r: 0.12 }], { n: 9 }), { p: [0, 3.1, 5.35] }), { c: '#846f4d', v: 0.06, surf: 'cloth' }));
  return out;
}

/** Tarred boards over a stone base, a gallery to see the ships from, and a lamp for those who are late. */
export function harbourHouse(_v: number, d: Detail, open = false): Prop {
  const out = house({ w: 9.2, d: 6.8, wall: 5.1, rise: 2.7, floor: 2.9, jetty: 0.14, footing: 1.2, plaster: '#4a463e', shutter: PAL.cream, roof: { kind: 'shingle', color: '#3c4a48', over: 0.4, ends: 0.4 }, doorX: -1.6, doorW: 1.6, windows: [[1.2, 1.9], [3.2, 1.9], [-3.2, 4.1], [0, 4.1], [3.2, 4.1]], side: [[0, 4.1]], chimney: [3.3, -1.4, 8.6], open }, d);
  out.push(part(join(xf(block(9.0, 0.14, 1.2), { p: [0, 3.0, 3.6] }), xf(block(9.0, 0.1, 0.1), { p: [0, 3.95, 4.12] }), ...[-4.4, -2.2, 0, 2.2, 4.4].map((x) => xf(block(0.12, 1.0, 0.12, { y0: 3.0 }), { p: [x, 0, 4.12] })), ...[-4.2, 4.2].map((x) => xf(block(0.18, 3.1, 0.18, { y0: 0 }), { p: [x, 0, 4.05] }))), timber));
  // The lantern on its ridge.
  out.push(part(xf(block(1.3, 1.5, 1.3, { y0: 7.3 }), { p: [-2.6, 0, 0] }), { ...plank, c: '#5a4b3b' }), part(xf(loft([{ y: 8.8, r: 0.62 }, { y: 9.8, r: 0.62 }], { n: 8 }), { p: [-2.6, 0, 0] }), { ...lit, glow: 1 }), part(xf(loft([{ y: 9.75, r: 1.05 }, { y: 10.0, r: 0.9 }, { y: 11, r: 0.05 }], { n: 8 }), { p: [-2.6, 0, 0] }), { c: '#3c4a48', v: 0.07, surf: 'slate' }));
  return out;
}

/** Under construction: the frame stands, the first boards are on, and somebody has gone for more nails. */
export function worksite(_v: number, d: Detail): Prop {
  const out: Prop = [part(block(6.8, 0.8, 5.6, { y0: -0.45 }), stone(0.6))], beams: Poly[] = [];
  for (const x of [-3.2, 0, 3.2]) for (const z of [-2.6, 2.6]) beams.push(xf(block(0.24, 3.0, 0.24, { y0: 0.3 }), { p: [x, 0, z] }));
  for (const z of [-2.6, 2.6]) beams.push(xf(block(6.7, 0.22, 0.22), { p: [0, 3.2, z] }));
  for (const x of [-3.2, 0, 3.2]) beams.push(xf(block(0.22, 0.22, 5.4), { p: [x, 3.2, 0] }));
  for (const x of [-3.2, 0]) for (const s of [-1, 1]) beams.push(xf(block(0.18, 3.4, 0.18), { p: [x, 4.3, s * 1.3], r: [-s * 0.9, 0, 0] }));
  if (!d) for (const s of [-1, 1]) for (const x of [-3.2, 3.2]) beams.push(xf(block(0.13, 1.6, 0.13), { p: [x, 2.5, s * 2.1], r: [s * 0.7, 0, 0] }));
  out.push(part(join(...beams), { ...timber, c: '#7a5f42' }));
  const r = mulberry32(7);
  out.push(part(join(...[0, 1, 2, 3, 4].map((i) => xf(block(3.0 - r() * 0.5, 0.42, 0.07), { p: [-1.6 - r() * 0.2, 0.75 + i * 0.44, -2.74] })), xf(block(3.1, 0.07, 1.4), { p: [1.6, 3.35, 1.8] })), { ...plank, c: '#85694a' }));
  if (!d) { out.push(part(join(...[-0.24, 0.24].map((x) => tube([[1.9 + x, 0, 4.1], [1.9 + x, 3.7, 2.8]], [0.05, 0.05], 5)), ...[0, 1, 2, 3, 4, 5, 6].map((i) => xf(block(0.5, 0.06, 0.06), { p: [1.9, 0.45 + i * 0.48, 3.95 - i * 0.17] }))), plank)); out.push(part(xf(loft([{ y: 0, r: 0.24 }, { y: 0.4, r: 0.3 }], { n: 8 }), { p: [1.2, 3.38, 1.7] }), plank)); }
  return out;
}
export { chimney, PLASTER };
