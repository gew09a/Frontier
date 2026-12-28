import { BUILDS } from '../../materials/way.ts';
import { mulberry32 } from '@frontier/shared';
import { PAL } from './palette.ts';
import { block, cloth, dome, join, loft, rock, tube, warp, xf, type Paint, type Poly, type V3, known, making } from '../../materials/geo/index.ts';
import { brass, chimney, door, gableEnd, gableRoof, house, iron, lit, moved, pennant, plank, PLASTER, PLASTER_WARM, rope, stone, THATCH, timber, windowAt, type Detail, hollow, openDoor } from './carpentry.ts';
import { part, type Prop } from './prop.ts';
import { sill } from './ways/craft.ts';

/** Civil buildings of a player settlement. Fronts face +z; bodies stay inside FOOTPRINTS, only roofs hang over. */

const ROOFS = ['#583a37', '#33474b', '#583f30'] as const;

export function cottage(v: number, d: Detail, open = false): Prop {
  const roof = v === 1 ? ({ kind: 'shingle', color: '#583f30' } as const) : ({ kind: 'thatch', color: THATCH } as const);
  const out = house({
    w: 6, d: 5, wall: 2.75, rise: v === 2 ? 2.55 : 2.25, roof: { ...roof, over: 0.6, ends: 0.55 }, plaster: v === 2 ? PLASTER_WARM : PLASTER, shutter: [PAL.teal, PAL.crimson, PAL.moss][v]!,
    doorX: v === 1 ? 1.4 : -1.3, windows: v === 1 ? [[-1.4, 1.75]] : [[1.35, 1.75]], side: [[0, 1.75]], chimney: [v === 1 ? -2.1 : 2.1, -0.9, 5.4], open,
  }, d);
  if (!d) {
    // Lean-to woodpile, flower box: signs of someone living here.
    const logs = [0, 1, 2, 3, 4].map((i) => xf(loft([{ y: -0.5, r: 0.13 }, { y: 0.5, r: 0.12 }], { n: 6 }), { r: [Math.PI / 2, 0, 0], p: [(BUILDS ? -3.12 : -2.86) + (i % 3) * 0.02, 0.2 + Math.floor(i / 2) * 0.24, -0.9 + (i % 2) * 0.27] }));
    out.push(part(join(...logs), plank));
    if (BUILDS) out.push(...sill(0.82, [v === 1 ? -1.4 : 1.35, 1.3, 2.46], 0.13 + v * 0.29)); else out.push(part(xf(block(1.1, 0.2, 0.26, { bev: 0.03 }), { p: [v === 1 ? -1.4 : 1.35, 1.2, 2.5] }), { c: PAL.wood }), part(join(...[-0.35, 0, 0.35].map((x) => xf(rock(mulberry32(v * 9 + 3), 0.16, { detail: 0 }), { p: [(v === 1 ? -1.4 : 1.35) + x, 1.38, 2.5] }))), { c: (f) => (f.g % 3 ? PAL.leaf : '#e8806a'), v: 0.1 }));
  }
  return out;
}

export function longhouse(v: number, d: Detail, open = false): Prop {
  const out = house({
    w: 10.8, d: 6, wall: 3.05, rise: 3.1, roof: v ? { kind: 'shingle', color: ROOFS[v]!, over: 0.6, ends: 0.8 } : { kind: 'thatch', color: THATCH, over: 0.7, ends: 0.8 },
    doorW: 1.9, doorH: 2.6, windows: [[-3.4, 1.9], [3.4, 1.9], [-1.95, 1.9], [1.95, 1.9]], side: [[-1.2, 1.9]], chimney: [2.2, 0, 7.1], open,
  }, d);
  // Crossed gable boards at both ends of the ridge: this is where the village eats together.
  for (const s of [-1, 1]) for (const k of [-1, 1]) out.push(part(xf(block(0.16, 2.1, 0.2, { tx: 0.6 }), { p: [s * 6.2, 6.35, k * 0.42], r: [k * 0.62, 0, 0] }), { c: v ? PAL.brassDark : PAL.wood, top: 0.15 }));
  if (!d) out.push(...moved(pennant([0, 0, 0], 2.3, 1.1, PAL.teal, d), { p: [-1.6, 2.6, 3.15], r: [0.5, 0, 0] }));
  return out;
}

export function storehouse(_v: number, d: Detail, open = false): Prop {
  const out = house({ w: 6.8, d: 5.6, wall: 3.0, rise: 2.5, gableFront: true, roof: { kind: 'shingle', color: '#583f30', over: 0.45, ends: 0.7 }, plaster: '#715d46', doorW: 2.3, doorH: 2.7, windows: [], side: [[0.6, 2.0]], shutter: null, open }, d);
  // Loading beam over the doors with a hanging sack: a warehouse by silhouette.
  out.push(part(join(xf(block(0.22, 0.24, 1.9), { p: [0, 4.7, 3.4] }), xf(block(0.16, 0.9, 0.16), { p: [0, 4.4, 3.0], r: [0.7, 0, 0] })), timber));
  if (d) return out;
  out.push(part(rope([[0, 4.6, 4.1], [0, 3.55, 4.1]]), { c: PAL.creamShade }), part(xf(rock(mulberry32(5), 0.36, { detail: 1, cuts: 0, squash: [0.9, 1.15, 0.9] }), { p: [0, 3.2, 4.1] }), { c: '#846f4d', v: 0.06 }));
  const crate = (p: V3, k: number, r: number): Prop => [part(xf(block(0.8 * k, 0.75 * k, 0.8 * k, { bev: 0.03 }), { p, r: [0, r, 0] }), plank), part(xf(join(block(0.86 * k, 0.1, 0.86 * k, { y0: -0.32 * k }), block(0.86 * k, 0.1, 0.86 * k, { y0: 0.24 * k })), { p, r: [0, r, 0] }), timber)];
  out.push(...crate([2.7, 0.38, 2.9], 1, 0.2), ...crate([2.55, 1.05, 2.85], 0.75, 0.6), part(xf(loft([{ y: 0, r: 0.3 }, { y: 0.4, r: 0.38 }, { y: 0.9, r: 0.3 }], { n: 8 }), { p: [-2.6, 0, 3.0] }), plank));
  return out;
}

export function smithy(_v: number, d: Detail, open = false): Prop {
  const out: Prop = [], way = open && !d;
  // Closed back room, open forge porch in front.
  out.push(part(block(6.8, 0.4, 5.4, { y0: way ? -0.35 : -0.25 }), stone(0.5)), part(way ? join(xf(block(6.4, 3, 0.32, { y0: 0 }), { p: [0, 0.05, -2.42] }), ...[-1, 1].map((s) => xf(block(0.3, 3, 2.7, { y0: 0 }), { p: [s * 3.05, 0.05, -1.2] }))) : xf(block(6.4, 3, 2.7, { y0: 0 }), { p: [0, 0.1, -1.2] }), stone(3)));
  out.push(part(xf(gableEnd(6.3, 5, 3.05, 1.7), {}), { c: '#655745', v: 0.05 }), ...gableRoof({ len: 6.4, span: 5.2, eave: 3.05, rise: 1.75, kind: 'slate', color: '#3e4146', over: 0.35 }, d));
  out.push(part(join(...[-1, 1].map((s) => xf(block(0.3, 3, 0.3, { y0: 0 }), { p: [s * 3, 0.1, 2.3] })), xf(block(6.4, 0.24, 0.26), { p: [0, 3.0, 2.3] })), timber));
  out.push(...chimney([1.7, 0, -0.9], 6.6, 1.15));
  out.push(part(xf(block(1.7, 1.3, 1.2, { bev: 0.08, y0: 0 }), { p: [1.7, 0.15, 0.5] }), stone(1.4)), part(xf(block(1.2, 0.3, 0.75), { p: [1.7, 1.45, 0.55] }), { c: PAL.ember, glow: 1, v: 0.1 }));
  if (d || way) return [...out, ...(d ? [] : [part(xf(dome([[-0.3, -0.42], [0.3, -0.42], [0.42, 0.2], [0, 0.45], [-0.42, 0.2]], [{ s: 1, z: 0 }, { s: 0.85, z: 0.08 }], 0.02), { p: [0, 3.7, 2.62], r: [-0.1, 0, 0] }), brass)])];
  out.push(part(xf(join(block(0.5, 0.5, 0.45, { y0: 0 }), xf(block(0.95, 0.26, 0.36, { bev: 0.05, tx: 1.15 }), { p: [0.05, 0.63, 0] })), { p: [-0.7, 0.15, 1.3] }), iron));
  out.push(part(xf(loft([{ y: 0, r: 0.34 }, { y: 0.55, r: 0.4 }], { n: 8 }), { p: [-2.3, 0.15, 1.6] }), plank), part(xf(dome([[-0.3, -0.42], [0.3, -0.42], [0.42, 0.2], [0, 0.45], [-0.42, 0.2]], [{ s: 1, z: 0 }, { s: 0.85, z: 0.08 }], 0.02), { p: [0, 3.7, 2.62], r: [-0.1, 0, 0] }), brass));
  return out;
}

export function townhouse(v: number, d: Detail, open = false): Prop {
  const three = v === 2, wall = three ? 6.4 : 5.5;
  return house({
    w: 5.2, d: 5.2, wall, rise: three ? 2.7 : 3.1, floor: 2.95, jetty: 0.22, gableFront: v !== 1, footing: 0.7, plaster: [PLASTER, PLASTER_WARM, '#90926f'][v]!, shutter: [PAL.crimson, PAL.teal, PAL.brassDark][v]!,
    roof: { kind: 'shingle', color: [ROOFS[1], ROOFS[0], '#593933'][v]!, over: 0.3, ends: 0.35 },
    doorX: v === 1 ? 1.1 : -0.95, windows: [[v === 1 ? -1.1 : 1.15, 1.85], [-1.2, 4.2], [1.2, 4.2], ...(three ? ([[0, 5.7]] as const) : [])], side: [[0, 4.2], [-1.2, 1.9]], chimney: [v === 1 ? -1.6 : 1.7, -1.4, wall + 3], open,
  }, d);
}

export function guildhall(v: number, d: Detail, open = false): Prop {
  const out = house({
    w: 10, d: 8, wall: 5.6, rise: 4, floor: 3.2, jetty: 0.2, footing: 1, roof: { kind: 'shingle', color: v ? '#583a37' : '#33474b', over: 0.45, ends: 0.5 }, plaster: PLASTER, shutter: v ? PAL.teal : PAL.crimson,
    doorW: 2, doorH: 2.7, windows: [[-3.4, 1.95], [3.4, 1.95], [-3.4, 4.4], [-1.2, 4.4], [1.2, 4.4], [3.4, 4.4]], side: [[-2, 4.4], [2, 4.4]], chimney: [-3.6, -1.6, 10.2], open,
  }, d);
  // Clock-less bell turret and a banner porch mark civic buildings.
  out.push(part(xf(block(1.7, 2.6, 1.7, { y0: 0 }), { p: [0, 9.0, 0] }), { c: PLASTER, v: 0.04 }), part(xf(loft([{ y: 0, r: 1.5 }, { y: 0.35, r: 1.3 }, { y: 2.6, r: 0.04 }], { n: 4 }), { p: [0, 11.5, 0] }), { c: v ? PAL.crimson : '#33474b', v: 0.07, top: 0.18, surf: 'slate' }));
  out.push(part(join(...[0, 1, 2, 3].map((i) => xf(block(0.7, 1.1, 0.1), { p: [Math.sin((i * Math.PI) / 2) * 0.86, 10.3, Math.cos((i * Math.PI) / 2) * 0.86], r: [0, (i * Math.PI) / 2, 0] }))), { c: PAL.brass, glow: 0.35, v: 0.05 }));
  if (d) return out;
  for (const s of [-1, 1]) out.push(part(xf(cloth({ w0: 0.9, w1: 0.86, len: 2.4, cols: 3, rows: 4, hem: (u) => 0.3 * (1 - Math.abs(u)) }), { p: [s * 1.95, 3.4, 4.25] }), { c: (f) => (f.y > 3.0 ? PAL.brass : v ? PAL.teal : PAL.crimson), v: 0.06, sway: (_x, y) => (3.4 - y) * 0.03, surf: 'cloth' }));
  out.push(part(join(...[-1, 1].map((s) => xf(block(0.3, 3.1, 0.3, { y0: 0 }), { p: [s * 1.35, 0, 3.95] })), xf(block(3.3, 0.25, 0.5, { bev: 0.05 }), { p: [0, 3.15, 3.95] })), timber));
  return out;
}

/** Boards aslant in an opening of the tower, to let the bell out and keep the rain from it, and the stone they are set in. */
function belfry(a: number): Prop {
  const at = { p: [Math.sin(a) * 1.7, 7.5, 3.1 + Math.cos(a) * 1.62] as V3, r: [0, a, 0] as V3 };
  return [part(xf(join(...[-0.72, -0.36, 0, 0.36, 0.72].map((y) => xf(block(1.08, 0.05, 0.24), { p: [0, y, 0.06], r: [0.7, 0, 0] }))), at), timber), part(xf(join(...[-1, 1].map((q) => xf(block(0.16, 2.0, 0.22), { p: [q * 0.62, 0, 0.04] })), xf(block(1.4, 0.18, 0.26), { p: [0, 1.0, 0.04] }), xf(block(1.5, 0.14, 0.32), { p: [0, -1.0, 0.06] })), at), { c: PAL.stoneShade, v: 0.05, top: 0.14, surf: 'stone' })];
}
/** What holds the glass: a wheel of stone in the rose with eight spokes to it, and lead in the lancets. */
function tracery(): Prop {
  const n = 16, rim = Array.from({ length: n }, (_, i) => { const q = (i / n) * Math.PI * 2; return xf(block(0.34, 0.2, 0.2), { p: [Math.sin(q) * 0.78, 4.6 + Math.cos(q) * 0.78, 4.82], r: [0, 0, -q] }); });
  const spokes = Array.from({ length: 4 }, (_, i) => xf(block(0.07, 1.44, 0.08), { p: [0, 4.6, 4.87], r: [0, 0, (i * Math.PI) / 4] })), hub = xf(loft([{ y: 0, r: 0.2 }, { y: 0.1, r: 0.17 }], { n: 10 }), { r: [Math.PI / 2, 0, 0], p: [0, 4.6, 4.83] });
  const lead = [-1, 1].flatMap((s) => [-3.6, -1.9, -0.2].flatMap((z) => [xf(block(0.05, 1.7, 0.05), { p: [s * 2.89, 2.1, z] }), ...[-0.45, 0, 0.45].map((y) => xf(block(0.05, 0.04, 0.55), { p: [s * 2.89, 2.1 + y, z] })), xf(block(0.16, 0.1, 0.72), { p: [s * 2.88, 1.2, z] }), xf(block(0.14, 0.12, 0.7), { p: [s * 2.87, 3.0, z] })]));
  return [part(join(...rim, ...spokes, hub), { c: PAL.stoneShade, v: 0.05, top: 0.14, surf: 'stone' }), part(join(...lead), { c: '#3a3634', v: 0.05, surf: 'stone' })];
}
/** Nave with a west tower. The steeple is the Town's signature on the skyline. */
export function chapel(_v: number, d: Detail, open = false): Prop {
  const out: Prop = [], S = stone(5, '#80786a', '#615a4e');
  const way = open && !d;
  out.push(part(xf(way ? hollow(5.6, 6.4, -0.3, 3.7, 0.3, [0, 2.6, 3.0]) : block(5.6, 4, 6.4, { y0: -0.3 }), { p: [0, 0, -1.6] }), S));
  out.push(...moved([part(gableEnd(6.3, 5.6, 3.65, 3.1), S), ...gableRoof({ len: 6.4, span: 5.6, eave: 3.65, rise: 3.1, kind: 'shingle', color: '#33474b', over: 0.35, ends: 0.3 }, d)], { r: [0, Math.PI / 2, 0], p: [0, 0, -1.6] }));
  // Tower over the door.
  out.push(part(xf(way ? join(hollow(3.6, 3.4, -0.3, 3.2, 0.36, [0, 1.9, 2.85]), block(3.6, 6.2, 3.4, { y0: 3.2, tx: 0.9, tz: 0.9 })) : block(3.6, 9.4, 3.4, { y0: -0.3, tx: 0.9, tz: 0.9 }), { p: [0, 0, 3.1] }), stone(9, '#857c6b', '#645c50')));
  out.push(part(xf(block(3.7, 0.34, 3.5, d ? {} : { bev: 0.08 }), { p: [0, 9.05, 3.1] }), { c: PAL.stoneShade, top: 0.15 }));
  out.push(part(xf(loft([{ y: 0, r: 2.45 }, { y: 0.5, r: 2.0 }, { y: 6.6, r: 0.05 }], { n: 4 }), { p: [0, 9.2, 3.1] }), { c: '#33474b', v: 0.07, top: 0.16, surf: 'slate' }));
  out.push(part(join(xf(loft([{ y: 0, r: 0.05 }, { y: 1.3, r: 0.05 }], { n: 4 }), { p: [0, 15.6, 3.1] }), xf(dome([[0, -0.42], [0.42, 0], [0, 0.42], [-0.42, 0]], [{ s: 1, z: 0.06 }, { s: 0.5, z: 0.1 }], 0.16), { p: [0, 16.6, 3.1] })), { ...brass, glow: 0.3 }));
  // Belfry openings with the bell catching light.
  for (let i = 0; i < 4; i++) { const a = (i * Math.PI) / 2; out.push(part(xf(block(1.1, 1.8, 0.14), { p: [Math.sin(a) * 1.66, 7.5, 3.1 + Math.cos(a) * 1.58], r: [0, a, 0] }), d ? { c: i % 2 ? '#3a2c34' : WARM, glow: i % 2 ? 0 : 0.45 } : { c: i % 2 ? '#2c2430' : '#8a6236', glow: i % 2 ? 0 : 0.2, v: 0.04 })); if (!d) out.push(...belfry(a)); }
  if (!d) out.push(...tracery());
  // Rose window and lancets.
  out.push(part(xf(loft([{ y: 0, r: 0.72 }, { y: 0.12, r: 0.72 }], { n: 8 }), { r: [Math.PI / 2, 0, 0], p: [0, 4.6, 4.72] }), { c: (f) => (f.g % 2 ? '#7fd3c8' : '#ffd27a'), glow: 0.7 }));
  for (const s of [-1, 1]) for (const z of [-3.6, -1.9, -0.2]) out.push(part(xf(block(0.12, 1.7, 0.55), { p: [s * 2.82, 2.1, z] }), { c: '#ffd27a', glow: 0.65, v: 0.05 }));
  if (d) { out.push(part(xf(block(1.6, 2.6, 0.2, { y0: 0 }), { p: [0, 0, 4.75] }), { c: PAL.leatherDark })); return out; }
  out.push(...(way ? openDoor(1.75, 2.7, [0, 0.05, 4.82]) : door(1.7, 2.7, [0, 0.05, 4.78], 0, true)));
  for (const s of [-1, 1]) for (const z of [-4.4, -2.75, -1.05]) out.push(part(xf(block(0.5, 3, 0.55, { y0: -0.2, tx: 0.5 }), { p: [s * 2.95, 0, z] }), S));
  return out;
}
const WARM = '#ffcf74';

export function market(v: number, d: Detail): Prop {
  const awn = [PAL.crimson, PAL.teal, PAL.brassDark][v]!, out: Prop = [];
  out.push(part(join(...[-1, 1].flatMap((x) => [-1, 1].map((z) => xf(block(0.13, z > 0 ? 2.45 : 2.9, 0.13, { y0: 0 }), { p: [x * 1.68, 0, z * 0.98] })))), timber));
  // Striped awning, higher at the back.
  const strips = d ? 1 : 6;
  for (let i = 0; i < strips; i++) { const w = 4 / strips, x = -2 + (i + 0.5) * w; out.push(part(xf(warp(block(w, 0.09, 2.9), (a, b, c) => [a, b - 0.09 * Math.cos(c * 1.2), c]), { p: [x, 2.75, 0.12], r: [0.24, 0, 0] }), { c: i % 2 ? PAL.cream : awn, v: 0.04, surf: 'cloth' })); }
  if (d) { out.push(part(xf(block(3.5, 0.95, 1.1, { y0: 0 }), { p: [0, 0, 0.35] }), plank)); return out; }
  // A counter of boards on a frame, a cloth over the end of it, and room underneath for what is not for sale.
  out.push(part(join(...[-0.36, 0, 0.36].map((z, i) => xf(block(3.6, 0.07, 0.35, { bev: 0.018 }), { p: [(i - 1) * 0.03, 0.93 + (i % 2) * 0.006, 0.35 + z] })), ...[0.74, 0.5, 0.26].map((y, i) => xf(block(3.42, 0.21, 0.05, { bev: 0.014 }), { p: [0, y, 0.88], r: [0, 0, (i - 1) * 0.004] })), ...[-1, 1].flatMap((s) => [0.7, 0.4].map((y) => xf(block(0.05, 0.27, 1.0, { bev: 0.014 }), { p: [s * 1.7, y, 0.36] })))), plank), part(join(...[-1.66, 0, 1.66].flatMap((x) => [-0.12, 0.82].map((z) => xf(block(0.1, 0.9, 0.1, { y0: 0 }), { p: [x, 0, z] })))), timber), part(xf(block(3.3, 0.66, 0.04, { y0: 0, bev: 0 }), { p: [0, 0.16, 0.8] }), { c: '#17110d', surf: 'none' }));
  const r = mulberry32(v + 40), goods: Poly[] = [];
  for (let i = 0; i < 9; i++) goods.push(xf(rock(r, 0.14, { detail: 1, cuts: 0, rough: 0.05 }), { p: [-1.4 + (i % 5) * 0.3, 1.08 + (i > 4 ? 0.16 : 0), 0.4 + r() * 0.3] }));
  out.push(part(join(...goods), { c: v === 0 ? '#d9723c' : v === 1 ? '#633135' : '#595e3c', v: 0.12 }), part(join(xf(block(0.6, 0.5, 0.5, { bev: 0.04 }), { p: [0.8, 1.2, 0.35] }), xf(loft([{ y: 0, r: 0.22 }, { y: 0.4, r: 0.26 }], { n: 7 }), { p: [1.4, 0.95, 0.4] })), { c: PAL.creamShade, v: 0.08 }));
  return out;
}

export function well(_v: number, d: Detail): Prop {
  const out: Prop = [part(loft([{ y: -0.2, r: 1.12 }, { y: 0.85, r: 1.02 }, { y: 0.98, r: 1.12 }, { y: 1.1, r: 1.08 }], { n: 10 }), stone(1.4)), part(loft([{ y: 1.1, r: 0.78 }, { y: 1.12, r: 0.78 }], { n: 10 }), { c: '#1f4a55', glow: 0.1 })];
  out.push(part(join(...[-1, 1].map((s) => xf(block(0.17, 2.7, 0.17, { y0: 0 }), { p: [s * 0.95, 0, 0] })), xf(block(2.2, 0.15, 0.15), { p: [0, 2.0, 0] })), timber), ...gableRoof({ len: 2.2, span: 1.9, eave: 2.55, rise: 0.8, kind: 'shingle', color: '#583f30', over: 0.2, ends: 0.1 }, d));
  if (!d) out.push(part(rope([[0.1, 2, 0], [0.1, 1.45, 0]]), { c: PAL.creamShade }), part(xf(loft([{ y: 0, r: 0.16 }, { y: 0.32, r: 0.21 }], { n: 7 }), { p: [0.1, 1.15, 0] }), plank));
  return out;
}

/** Tilled strips with a crop; walkable, so everything stays below the knee. */
export function field(v: number, d: Detail): Prop {
  const out: Prop = [], rows = d ? 3 : 6, W = 5.4;
  out.push(part(block(W + 0.6, 0.16, W + 0.4, { y0: -0.09 }), { c: '#4a3c2f', v: 0.06 }));
  for (let i = 0; i < rows; i++) {
    const z = -W / 2 + ((i + 0.5) * W) / rows, h = v === 1 ? 0.3 : 0.55;
    out.push(part(xf(loft([{ y: -W / 2, rx: 0.02, rz: 0.24 }, { y: W / 2, rx: 0.02, rz: 0.24 }], { n: 4 }), { r: [0, 0, Math.PI / 2], p: [0, 0.07, z] }), { c: '#544537', v: 0.08 }));
    out.push(part(xf(warp(block(W * 0.96, h, 0.3 * (d ? 1.8 : 1), { tz: 0.45, y0: 0 }), (x, y, zz) => [x, y * (1 + 0.14 * Math.sin(x * 5 + i * 2)), zz]), { p: [0, 0.08, z] }), { c: v === 1 ? (i % 2 ? '#4f5935' : '#595e3c') : '#86713e', v: 0.12, top: 0.2, sway: (_x, y) => Math.max(0, y - 0.1) * 0.16 }));
  }
  if (!d) for (const x of [-1, 1]) for (const z of [-1, 0, 1]) out.push(part(xf(block(0.11, 0.8, 0.11, { y0: 0, tx: 0.7 }), { p: [(x * (W + 0.7)) / 2, 0, (z * W) / 2] }), plank));
  return out;
}

/** Tower mill. The sails are spun in the vertex shader: `sway` = -hub height. */
export function windmill(_v: number, d: Detail): Prop {
  const hub = 7.5, out: Prop = [];
  out.push(part(loft([{ y: -0.3, r: 2.4 }, { y: 1.5, r: 2.2 }, { y: 1.55, r: 2.05 }], { n: 8 }), stone(3)), part(loft([{ y: 1.5, r: 2.02 }, { y: 6.6, r: 1.42 }], { n: 8 }), { c: PLASTER, v: 0.045, fade: [1.4, 3.4, 0.84] }));
  if (!d) out.push(part(join(...[0, 1, 2, 3, 4, 5, 6, 7].map((i) => { const a = (i / 8) * 6.283; return tube([[Math.sin(a) * 2.03, 1.55, Math.cos(a) * 2.03], [Math.sin(a) * 1.44, 6.6, Math.cos(a) * 1.44]], [0.09, 0.08], 4); }), loft([{ y: 3.9, r: 1.8 }, { y: 4.1, r: 1.78 }], { n: 8 })), timber));
  // Cap leans into the wind.
  out.push(part(loft([{ y: 6.55, r: 1.75 }, { y: 6.85, r: 1.72 }, { y: 8.0, r: 1.25, z: -0.1 }, { y: 9.2, r: 0.12, z: -0.3 }], { n: 8 }), { c: PAL.crimson, v: 0.08, top: 0.18, surf: 'slate' }));
  out.push(part(xf(loft([{ y: 0, r: 0.24 }, { y: 1.25, r: 0.2 }], { n: 6 }), { r: [Math.PI / 2, 0, 0], p: [0, hub, 1.2] }), timber));
  const sails: Poly[] = [], cloths: Poly[] = [];
  for (let i = 0; i < 4; i++) {
    const r: V3 = [0, 0, (i * Math.PI) / 2 + 0.35], p: V3 = [0, hub, 2.5];
    sails.push(xf(block(0.2, 5, 0.14, { y0: 0.1, tx: 0.6 }), { r, p }));
    if (!d) for (const y of [1.3, 2.3, 3.3, 4.3]) sails.push(xf(xf(block(1.15, 0.09, 0.08), { p: [0.52, y, 0.02] }), { r, p }));
    cloths.push(xf(xf(block(1.05, 3.9, 0.05, { y0: 0 }), { p: [0.62, 0.95, 0.04], r: [0, 0.16, 0] }), { r, p }));
  }
  const spin = () => -hub;
  out.push(part(join(...sails, xf(loft([{ y: -0.1, r: 0.36 }, { y: 0.35, r: 0.2 }], { n: 6 }), { r: [Math.PI / 2, 0, 0], p: [0, hub, 2.45] })), { ...timber, sway: spin }), part(join(...cloths), { c: PAL.cream, v: 0.05, sway: spin }));
  if (d) return out;
  out.push(...door(1.3, 2.4, [0, 0.05, 2.18]), ...windowAt(0.6, 0.75, [0, 5.2, 1.62], 0, d, null));
  return out;
}

// ── Landmarks and small things ──────────────────────────────────────────────────

/** Respawn stone. The one light that burns at every tier, so home is findable from anywhere. */
export function waystone(_v: number, d: Detail): Prop {
  const glyph: Paint = { c: '#7fe6d6', glow: 0.95, v: 0.05 };
  const out: Prop = [
    part(loft([{ y: -0.3, r: 1.7 }, { y: 0.14, r: 1.6 }, { y: 0.16, r: 1.2 }, { y: 0.36, r: 1.12 }], { n: 8 }), stone(0.6)),
    part(loft([{ y: 0.3, rx: 0.62, rz: 0.42, sq: 0.6 }, { y: 1.7, rx: 0.58, rz: 0.38, sq: 0.55, x: 0.03 }, { y: 2.75, rx: 0.48, rz: 0.32, sq: 0.5, x: -0.02 }, { y: 3.3, rx: 0.2, rz: 0.18, sq: 0.3, x: 0.06, tx: 0.4 }], { n: 8 }), { c: (f) => (f.ny > 0.5 ? '#626246' : f.g % 3 ? '#83755a' : PAL.stoneShade), v: 0.09, fade: [0, 1.2, 0.75] }),
    part(join(xf(block(0.13, 1.5, 0.9, {}), { p: [0, 1.55, 0] }), xf(dome([[0, -0.3], [0.26, 0], [0, 0.3], [-0.26, 0]], [{ s: 1, z: 0.4 }, { s: 0.5, z: 0.46 }], 0.02), { p: [0.02, 2.5, 0] })), glyph),
  ];
  // Slow ring of light above the stone.
  out.push(part(join(...[0, 1, 2, 3, 4].map((i) => { const a = i * 1.257; return xf(loft([{ y: -0.26, r: 0.01 }, { y: 0, r: 0.1 }, { y: 0.26, r: 0.01 }], { n: 4 }), { p: [Math.sin(a) * 0.95, 3.0 + (i % 2) * 0.2, Math.cos(a) * 0.95] }); })), { ...glyph, sway: () => -1000 }));
  if (!d) out.push(part(join(...[0, 1, 2, 3].map((i) => { const a = i * 1.57 + 0.78; return xf(rock(mulberry32(i + 3), 0.26, { detail: 0 }), { p: [Math.sin(a) * 1.35, 0.2, Math.cos(a) * 1.35] }); })), stone(0.5)));
  return out;
}

export function campfire(_v: number, _d: Detail): Prop {
  const r = mulberry32(12), logs = [0, 1, 2, 3].map((i) => { const a = i * 1.57 + 0.3; return tube([[Math.sin(a) * 0.55, 0.05, Math.cos(a) * 0.55], [0, 0.52, 0]], [0.1, 0.07], 5); });
  return [
    part(join(...Array.from({ length: 8 }, (_, i) => { const a = i * 0.785; return xf(rock(r, 0.17, { detail: 0 }), { p: [Math.sin(a) * 0.66, 0.06, Math.cos(a) * 0.66] }); })), stone(0.4)), part(join(...logs), timber),
    part(xf(rock(r, 0.3, { detail: 0, squash: [1, 0.4, 1] }), { p: [0, 0.12, 0] }), { c: PAL.ember, glow: 1 }),
    part(join(...[0, 1, 2, 3].map((i) => { const a = i * 1.9, k = i ? 0.62 : 1, q = i ? 0.2 : 0; return xf(loft([{ y: 0, r: 0.15 * k }, { y: 0.3 * k, r: 0.2 * k }, { y: 0.75 * k, r: 0.09 * k, x: 0.05 }, { y: 1.2 * k, r: 0.004, x: -0.04 }], { n: 5 }), { p: [Math.sin(a) * q, 0.14, Math.cos(a) * q] }); })), { c: (f) => (f.y > 0.8 ? PAL.ember : PAL.emberHot), glow: 1, sway: (_x, y) => Math.max(0, y - 0.2) * 0.25 }),
  ];
}

/** Traveller's ridge tent, open at the front. */
export function campTent(v: number, d: Detail): Prop {
  const c = [PAL.teal, PAL.cream, PAL.crimson][v]!, L = 2.9;
  const side = (s: number): Poly => extrudeZ([[s * 1.55, -0.05], [s * 1.55 + s * 0.06, 0.05], [0.0, 2.25], [0, 2.14]], -L / 2, L / 2);
  const out: Prop = [
    part(join(side(-1), side(1)), { c: (f) => (Math.abs(f.z) > L / 2 - 0.35 ? PAL.brassDark : c), v: 0.06, top: 0.12 }),
    part(extrudeZ([[-1.5, 0], [1.5, 0], [0, 2.12]], -L / 2 + 0.12, -L / 2 + 0.2), { c: PAL.creamShade, v: 0.05 }),
    part(join(...[-1, 1].map((s) => tube([[s * 1.55, -0.1, L / 2 - 0.1], [0, 2.3, L / 2 - 0.1], [-s * 0.2, 2.6, L / 2 - 0.1]], [0.05, 0.045, 0.03], 4)), tube([[0, 2.24, -L / 2], [0, 2.24, L / 2 + 0.15]], [0.05, 0.05], 4)), timber),
  ];
  if (!d) out.push(part(xf(block(1.1, 0.2, 2, { bev: 0.06 }), { p: [0.4, 0.1, -0.2] }), { c: PAL.crimsonDark, v: 0.06 }), part(rope([[0, 2.2, L / 2 + 0.1], [0.2, 0, L / 2 + 1.3]], 0.025), { c: PAL.creamShade }));
  return out;
}
/** Same as extrude, along z with an (x, y) profile. */
const extrudeZ = (profile: readonly (readonly [number, number])[], z0: number, z1: number): Poly => {
  const n = profile.length, out: Poly = { p: [], f: [], g: [] };
  let area = 0;
  profile.forEach(([x, y], i) => { const [x2, y2] = profile[(i + 1) % n]!; area += x * y2 - x2 * y; });
  const pts = area < 0 ? [...profile].reverse() : profile;
  for (const z of [z0, z1]) for (const [x, y] of pts) out.p.push(x, y, z);
  for (let i = 0; i < n; i++) { const j = (i + 1) % n; out.f.push(i, j, n + j, i, n + j, n + i); out.g.push(i, i); }
  for (let i = 1; i + 1 < n; i++) { out.f.push(0, i + 1, i); out.g.push(n); out.f.push(n, n + i, n + i + 1); out.g.push(n + 1); }
  return making.on ? known(out, { as: 'prism', size: [z1 - z0, 0, 0], outline: profile.map(([x, y]) => [y, x] as const), at: (x, y, z) => [z, y, x + (z0 + z1) / 2] }) : out;
};

export function statue(v: number, d: Detail): Prop {
  const S = stone(5, '#8d8577', '#6a6357');
  const out: Prop = [part(join(block(2.4, 0.5, 2.4, { y0: -0.2, bev: 0.08 }), block(1.8, 1.5, 1.8, { y0: 0.3, tx: 0.88, tz: 0.88, bev: 0.06 })), S)];
  // A robed founder raising a lantern (or a sword).
  const fig = join(
    loft([{ y: 1.8, rx: 0.6, rz: 0.55 }, { y: 2.8, rx: 0.42, rz: 0.36 }, { y: 3.7, rx: 0.52, rz: 0.34 }, { y: 3.95, rx: 0.2, rz: 0.2 }, { y: 4.25, rx: 0.23, rz: 0.25 }, { y: 4.5, rx: 0.1, rz: 0.1 }], { n: d ? 6 : 8 }),
    tube([[-0.45, 3.7, 0], [-0.62, 4.3, 0.15], [-0.55, 4.95, 0.25]], [0.17, 0.14, 0.11], 5), tube([[0.45, 3.65, 0], [0.66, 3.05, 0.12], [0.4, 2.7, 0.35]], [0.17, 0.14, 0.11], 5),
  );
  out.push(part(fig, { c: v ? '#7b6a49' : '#5f7369', v: 0.07, top: 0.18 }), part(v ? xf(loft([{ y: 0, rx: 0.08, rz: 0.03 }, { y: 1.5, rx: 0.07, rz: 0.02 }, { y: 1.75, r: 0.004 }], { n: 4 }), { p: [-0.55, 4.95, 0.25] }) : xf(rock(mulberry32(3), 0.24, { detail: 0, cuts: 0 }), { p: [-0.55, 5.2, 0.25] }), v ? brass : lit));
  out.push(part(xf(block(0.9, 0.5, 0.06), { p: [0, 1.0, 0.88] }), brass));
  return out;
}

