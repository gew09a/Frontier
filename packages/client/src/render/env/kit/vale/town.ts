import { MAGE, MAGE_STAIR, mulberry32 } from '@frontier/shared';
import { SPIN_ORBIT } from '../../../materials/index.ts';
import { block, dome, join, loft, rock, tube, warp, xf, type Paint, type Poly, type V3 } from '../../../materials/geo/index.ts';
import { brass, chimney, door, gableEnd, gableRoof, hollow, house, iron, lit, moved, openDoor, plank, PLASTER, PLASTER_WARM, rope, stone, timber, type Detail } from '../carpentry.ts';
import { PAL } from '../palette.ts';
import { part, type Prop } from '../prop.ts';
import { ringStair } from './works.ts';

/** The houses Larkwell is known by. Fronts face +z; bodies stay inside FOOTPRINTS, only roofs hang over. */
const TILE = '#5c3733', SLATE = '#3f454b', SHINGLE = '#4f4034';
const TAU = Math.PI * 2;
/** Water that moves: small steady licks, on the same clock as fire but hardly wider than a hand. */
const RUN = 10.035, LAP = 10.012;
const water: Paint = { c: '#4d6a6e', v: 0.05, top: 0.1, glow: 0.12, surf: 'none' };

/** A board on an iron arm, square to the wall. `face` is what is painted on it, in its own plane. */
function sign(p: V3, w: number, h: number, face: readonly Poly[], color: string, d: Detail): Prop {
  const t = { p }, out: Prop = [
    part(xf(join(block(0.09, 0.09, w + 0.7), xf(block(0.07, 0.07, 0.95), { p: [0, -0.28, -0.25], r: [0.65, 0, 0] })), { p: [p[0], p[1] + h / 2 + 0.22, p[2] - 0.1] }), iron),
    part(xf(block(0.12, h, w, { bev: 0.03 }), t), { c: '#3d3027', v: 0.06, surf: 'timber' }), part(xf(block(0.15, h - 0.16, w - 0.16), t), { c: '#4e4433', v: 0.05, surf: 'timber' }),
  ];
  if (!d) out.push(part(xf(join(...[-1, 1].map((s) => tube([[0, h / 2, s * w * 0.32], [0, h / 2 + 0.24, s * w * 0.32]], [0.02, 0.02], 3))), t), iron));
  for (const s of [-1, 1]) out.push(part(xf(join(...face), { r: [0, (s * Math.PI) / 2, 0], p: [p[0] + s * 0.075, p[1], p[2]] }), { c: color, v: 0.04, glow: 0.1, surf: 'none' }));
  return out;
}

/** A lark going up: body, one raised wing, tail. Drawn in the XY plane, about a metre long. */
export function lark(k = 1): Poly[] {
  const flat = (pts: readonly (readonly [number, number])[]) => dome(pts, [{ s: 1, z: 0 }, { s: 0.72, z: 0.035 }], 0.01);
  return [flat([[-0.34, -0.2], [-0.02, -0.16], [0.24, 0.02], [0.34, 0.16], [0.26, 0.25], [0.08, 0.16], [-0.2, -0.06]]), flat([[-0.02, 0.06], [0.1, 0.12], [0.02, 0.32], [-0.3, 0.5], [-0.2, 0.26]]), flat([[-0.3, -0.18], [-0.24, -0.06], [-0.52, -0.2], [-0.62, -0.3]]), flat([[0.32, 0.16], [0.46, 0.2], [0.3, 0.22]])].map((p) => xf(p, { s: k }));
}

const barrel = (p: V3, k = 1): Prop => [part(xf(loft([{ y: 0, r: 0.27 * k }, { y: 0.22 * k, r: 0.335 * k }, { y: 0.62 * k, r: 0.335 * k }, { y: 0.84 * k, r: 0.27 * k }], { n: 12 }), { p }), plank), part(xf(join(...[0.16, 0.66].map((y) => loft([{ y: y * k, r: 0.335 * k }, { y: (y + 0.07) * k, r: 0.342 * k }], { n: 12, capTop: false, capBot: false }))), { p }), iron)];
const lantern = (p: V3): Prop => [part(xf(join(loft([{ y: -0.2, r: 0.11 }, { y: -0.16, r: 0.12 }], { n: 6 }), loft([{ y: 0.12, r: 0.15 }, { y: 0.28, r: 0.03 }], { n: 6 })), { p }), iron), part(xf(loft([{ y: -0.16, r: 0.085 }, { y: 0.12, r: 0.1 }], { n: 6 }), { p }), { c: '#ffb765', glow: 1, v: 0, surf: 'none' })];

/** The Lark's Rest. A long house with a second one shoved through its front, and a porch that never empties. */
export function inn(_v: number, d: Detail, open = false): Prop {
  const out = moved(house({
    w: 12.2, d: 6.6, wall: 5.3, rise: 3.5, floor: 2.9, jetty: 0.22, footing: 0.8, roof: { kind: 'shingle', color: TILE, over: 0.5, ends: 0.35 }, plaster: PLASTER_WARM, shutter: PAL.moss,
    doorX: 1.5, doorW: 1.6, doorH: 2.55, windows: [[3.4, 1.95], [5.05, 1.95], [0.4, 4.2], [2.4, 4.2], [4.6, 4.2]], side: [[-1.4, 1.95], [1.2, 1.95], [-1.4, 4.2], [1.2, 4.2]], chimney: [4.6, -1.0, 9.9], open,
  }, d), { p: [0, 0, -1.05] });
  // The front wing: older, taller, leaning into the square. Its own door was walled up long ago.
  out.push(...moved(house({ w: 4.7, d: 8.3, wall: 5.7, rise: 3.6, floor: 3.0, jetty: 0.26, footing: 0.8, gableFront: true, noDoor: true, roof: { kind: 'shingle', color: TILE, over: 0.4, ends: 0.5 }, plaster: PLASTER, shutter: PAL.moss, windows: [[-1.05, 1.95], [0.95, 1.95], [-1.1, 4.3], [1.1, 4.3], [0, 6.6]], side: [[2.6, 4.4]] }, d), { p: [-3.7, 0, 0.05] }));
  out.push(...chimney([-5.6, 0, -1.8], 9.2, 1.0));
  // Porch: a lean-to on posts that have been leaned on.
  const posts = [-0.7, 2.5, 5.7].map((x) => xf(block(0.22, 2.75, 0.22, { y0: 0 }), { p: [x, 0.1, 4.0], r: [0, 0, 0.02 * (x - 2)] }));
  out.push(part(join(...posts, xf(block(6.9, 0.2, 0.22), { p: [2.5, 2.85, 4.0], r: [0, 0, -0.008] })), timber), part(xf(warp(block(7.1, 0.16, 2.45), (x, y, z) => [x, y - 0.05 * Math.cos(x * 0.9), z]), { p: [2.55, 3.16, 3.15], r: [0.3, 0, 0] }), { c: SHINGLE, v: 0.07, surf: 'slate' }), part(xf(block(6.9, 0.24, 1.9, { y0: -0.1 }), { p: [2.5, 0, 3.1] }), stone(0.4)));
  // The sign hangs from the wing, where everyone coming from the square walks into it.
  out.push(...sign([-1.0, 3.75, 4.35], 1.35, 1.1, lark(1.05), '#c9a765', d));
  if (d) return out;
  out.push(...lantern([0.55, 2.55, 3.95]), ...lantern([-3.7, 3.35, 4.4]), ...barrel([5.3, 0.14, 3.2]), ...barrel([4.75, 0.14, 2.75], 0.9));
  out.push(part(join(xf(block(2.2, 0.1, 0.42), { p: [3.1, 0.58, 3.55] }), ...[-0.9, 0.9].map((x) => xf(block(0.1, 0.5, 0.36, { y0: 0 }), { p: [3.1 + x, 0.1, 3.55] }))), plank));
  return out;
}

/** Nell's store: a shop below, her rooms above, and everything she sells under a patched awning. */
export function store(_v: number, d: Detail, open = false): Prop {
  const out = moved(house({
    w: 8.2, d: 4.9, wall: 4.9, rise: 2.6, floor: 2.8, jetty: 0.2, footing: 0.5, roof: { kind: 'shingle', color: SLATE, over: 0.45, ends: 0.4 }, plaster: PLASTER, shutter: PAL.crimson,
    doorX: 2.5, doorW: 1.3, windows: [[-2.8, 4.0], [-0.6, 4.0], [1.9, 4.0]], side: [[0, 4.0], [0, 1.8]], chimney: [-3.1, -0.8, 7.9], open,
  }, d), { p: [0, 0, -0.5] });
  // Shop window: wide, low and lit.
  out.push(part(xf(block(3.6, 1.35, 0.14), { p: [-1.35, 1.65, 1.9] }), { ...lit, glow: 0.62 }), part(join(...[-3.15, -1.35, 0.45].map((x) => xf(block(0.14, 1.6, 0.2), { p: [x, 1.65, 1.94] })), xf(block(3.9, 0.16, 0.5), { p: [-1.35, 0.92, 2.05] }), xf(block(3.9, 0.14, 0.2), { p: [-1.35, 2.38, 1.96] })), timber));
  const strips = d ? 1 : 5;
  for (let i = 0; i < strips; i++) { const w = 4.4 / strips; out.push(part(xf(warp(block(w, 0.06, 1.7), (a, b, c) => [a, b - 0.1 * Math.cos(c * 1.7 + i) - (c > 0.8 ? 0.06 * (i % 3) : 0), c]), { p: [-1.35 - 2.2 + (i + 0.5) * w, 2.62, 2.55], r: [0.34, 0, 0] }), { c: i % 2 ? '#7b7159' : i === 2 ? '#5a4434' : PAL.crimson, v: 0.05, surf: 'cloth' })); }
  out.push(...sign([3.75, 3.1, 2.55], 1.0, 0.85, [dome([[-0.26, -0.28], [0.26, -0.28], [0.32, 0.02], [0.16, 0.22], [-0.16, 0.22], [-0.32, 0.02]], [{ s: 1, z: 0 }, { s: 0.7, z: 0.05 }]), xf(block(0.2, 0.1, 0.06), { p: [0, 0.29, 0] })], '#b59a63', d));
  if (d) return out;
  // What does not fit inside stands in front of it.
  const r = mulberry32(8), sack = (p: V3, k: number): Poly => xf(rock(r, 0.32 * k, { detail: 1, cuts: 0, rough: 0.05, squash: [1, 1.15, 0.9] }), { p });
  out.push(part(join(sack([-3.6, 0.3, 2.5], 1), sack([-3.05, 0.27, 2.62], 0.9), sack([-3.4, 0.72, 2.45], 0.8)), { c: '#7f7051', v: 0.06, surf: 'cloth' }), ...barrel([0.95, 0, 2.55], 0.95));
  out.push(part(join(...[0, 1, 2].map((i) => xf(block(0.72, 0.34, 0.5, { bev: 0.02, y0: 0 }), { p: [-2.1 + i * 0.82, 0, 2.5], r: [0.12, 0, 0] }))), plank), part(join(...[0, 1, 2, 3, 4, 5, 6, 7, 8].map((i) => xf(rock(r, 0.12, { detail: 1, cuts: 0 }), { p: [-2.34 + Math.floor(i / 3) * 0.82 + (i % 3) * 0.23, 0.38, 2.5 + (i % 2) * 0.16] }))), { c: (f) => (f.x < -1.7 ? '#7a4a34' : f.x < -0.9 ? '#5c6240' : '#8a6a3c'), v: 0.12, surf: 'none' }));
  out.push(...lantern([1.55, 2.5, 2.15]));
  return out;
}

/** Greta's armoury: stone to the eaves, small windows, iron on the door. The one house that would stand a siege. */
export function armory(_v: number, d: Detail, open = false): Prop {
  const way = open && !d, out: Prop = [part(xf(way ? hollow(6.95, 4.65, -0.3, 3.6, 0.5, [1.1, 1.5, 2.45]) : block(7.0, 3.9, 4.7, { y0: -0.3, tx: 0.97, tz: 0.97 }), { p: [0, 0, -0.5] }), stone(4, '#777062', '#5a544a'))];
  out.push(...moved([part(gableEnd(6.7, 4.6, 3.55, 2.3), stone(9, '#776f61', '#5a544a')), ...gableRoof({ len: 6.8, span: 4.6, eave: 3.55, rise: 2.3, kind: 'slate', color: SLATE, over: 0.4, ends: 0.3 }, d)], { p: [0, 0, -0.5] }), ...chimney([-2.6, 0, -1.4], 7.0, 0.9));
  // Buttresses at the corners, a heavy porch over the door.
  out.push(part(join(...[-1, 1].flatMap((x) => [-1, 1].map((z) => xf(block(0.75, 3.1, 0.7, { y0: -0.3, tx: 0.6, tz: 0.6 }), { p: [x * 3.2, 0, -0.5 + z * 2.2] })))), stone(3, '#6d6658', '#544e45')));
  out.push(part(join(...[-1, 1].map((s) => xf(block(0.3, 2.9, 0.3, { y0: 0 }), { p: [1.1 + s * 1.25, 0, 2.7] })), xf(block(3.1, 0.28, 0.32), { p: [1.1, 2.95, 2.7] })), timber), ...moved(gableRoof({ len: 1.7, span: 2.9, eave: 3.0, rise: 1.1, kind: 'slate', color: SLATE, over: 0.2, ends: 0.1 }, 1), { r: [0, Math.PI / 2, 0], p: [1.1, 0, 2.15] }));
  const shield: readonly (readonly [number, number])[] = [[-0.5, -0.1], [-0.3, -0.5], [0, -0.75], [0.3, -0.5], [0.5, -0.1], [0.52, 0.5], [0, 0.6], [-0.52, 0.5]];
  out.push(part(xf(dome(shield, [{ s: 1, z: 0 }, { s: 0.9, z: 0.09 }, { s: 0.4, z: 0.16 }], 0.04), { p: [1.1, 3.55, 3.08] }), { c: (f) => (f.g < 8 ? PAL.steel : PAL.crimson), v: 0.05, surf: 'metal' }));
  for (const x of [-2.2, -1.1]) out.push(part(xf(block(0.34, 0.95, 0.16), { p: [x, 1.9, 1.84] }), lit));
  if (d) { out.push(part(xf(block(1.4, 2.5, 0.2, { y0: 0 }), { p: [1.1, 0, 1.86] }), { c: PAL.leatherDark, surf: 'timber' })); return out; }
  out.push(...(way ? openDoor : door)(1.4, 2.4, [1.1, 0.05, 1.88]), ...lantern([-0.5, 2.6, 2.05]));
  // A suit of plate on a stand, and shields against the wall.
  out.push(part(join(xf(loft([{ y: 0.55, r: 0.2 }, { y: 0.95, rx: 0.3, rz: 0.22 }, { y: 1.35, rx: 0.36, rz: 0.24 }, { y: 1.5, r: 0.12 }], { n: 10 }), { p: [-1.6, 0, 2.6] }), xf(loft([{ y: 1.52, r: 0.15 }, { y: 1.72, r: 0.17 }, { y: 1.9, r: 0.05 }], { n: 9 }), { p: [-1.6, 0, 2.6] }), ...[-1, 1].map((s) => xf(rock(mulberry32(4), 0.17, { detail: 1, cuts: 0 }), { p: [-1.6 + s * 0.4, 1.34, 2.6] }))), { c: PAL.steel, v: 0.06, top: 0.24, surf: 'metal' }), part(join(xf(block(0.09, 0.6, 0.09, { y0: 0 }), { p: [-1.6, 0, 2.6] }), xf(block(0.6, 0.07, 0.4, { y0: 0 }), { p: [-1.6, 0, 2.6] })), timber));
  out.push(part(join(...[[-2.75, 0.5, 0.3], [-2.45, 0.46, -0.2]].map(([x, y, r]) => xf(loft([{ y: 0, r: 0.45 }, { y: 0.06, r: 0.42 }, { y: 0.12, r: 0.12 }, { y: 0.18, r: 0.1 }], { n: 14 }), { r: [Math.PI / 2 - 0.28, 0, r!], p: [x!, y!, 2.1 + (x! + 2.75) * 0.6] }))), { c: PAL.wood, v: 0.07, surf: 'timber' }));
  return out;
}

/**
 * Quillon's tower. Every storey was built by someone who disagreed with the last one, and the light
 * in the top room is not a candle. The crooked hat of it is what one steers by in the south-west.
 */
export function mageTower(_v: number, d: Detail, which: 'all' | 'low' | 'high' = 'all'): Prop {
  const n = d ? 9 : 16, S = stone(9, '#6f6a66', '#524e50'), low: Prop = [], high: Prop = [], open = which === 'high' && !d;
  low.push(part(loft([{ y: -0.5, r: 3.35 }, { y: 0.7, r: 3.1 }, { y: 0.9, r: 2.75 }, { y: 3.6, r: 2.42, x: 0.12 }, { y: 6.4, r: 2.15, x: 0.55, z: 0.1 }, { y: 8.3, r: 2.05, x: 0.5, z: 0.35 }], { n, capTop: false }), S));
  // The top room juts out over the square on brackets.
  // From the stair one goes in through a door that he never shuts.
  const wide = 0.3, gap: readonly [number, number] = [MAGE.door + wide, MAGE.door - wide + TAU];
  high.push(part(open ? join(loft([{ y: 8.1, r: 2.1, x: 0.5, z: 0.35 }, { y: 8.9, r: 2.95, x: 0.42, z: 0.5 }], { n }), loft([{ y: 8.9, r: 2.95, x: 0.42, z: 0.5 }, { y: 11.2, r: 2.83, x: 0.24, z: 0.54 }], { n: 20, arc: gap, thick: 0.12 }), loft([{ y: 11.15, r: 2.83, x: 0.24, z: 0.54 }, { y: 11.7, r: 2.8, x: 0.2, z: 0.55 }], { n })) : loft([{ y: 8.1, r: 2.1, x: 0.5, z: 0.35 }, { y: 8.9, r: 2.95, x: 0.42, z: 0.5 }, { y: 11.7, r: 2.8, x: 0.2, z: 0.55 }], { n }), { c: (f) => (f.ny < -0.2 ? PAL.woodDark : '#8b8271'), v: 0.04, top: 0.08, fade: [8.6, 10.4, 0.62], surf: 'plaster' }));
  // The hat: it bends, twice.
  high.push(part(loft([{ y: 11.3, r: 3.65, x: 0.2, z: 0.55, tx: 0.05 }, { y: 11.75, r: 3.35, x: 0.2, z: 0.55, tx: 0.05 }, { y: 13.6, r: 2.0, x: -0.05, z: 0.4 }, { y: 15.6, r: 1.05, x: -0.6, z: 0.1, tx: -0.12 }, { y: 17.2, r: 0.5, x: -1.5, z: -0.1, tx: -0.4 }, { y: 18.1, r: 0.04, x: -2.5, z: -0.2 }], { n }), { c: '#383a52', v: 0.06, top: 0.16, surf: 'slate' }));
  high.push(part(xf(loft([{ y: -0.16, r: 0.02 }, { y: 0, r: 0.17 }, { y: 0.16, r: 0.02 }], { n: 5 }), { p: [-2.55, 18.15, -0.2] }), { c: '#b9a0ff', glow: 1, surf: 'none' }));
  // One great round window, facing the square, and a few that light the stair.
  const rim = Array.from({ length: d ? 0 : 14 }, (_, i) => { const a = (i / 14) * TAU; return xf(block(0.46, 0.2, 0.24), { p: [Math.sin(a) * 1.04, Math.cos(a) * 1.04, 0], r: [0, 0, -a] }); });
  high.push(part(xf(loft([{ y: 0, r: 0.98 }, { y: 0.12, r: 0.96 }], { n: d ? 9 : 18 }), { r: [Math.PI / 2, 0, 0], p: [0.35, 10.35, 3.32] }), { c: '#a99bff', glow: 0.95, v: 0.05, surf: 'none' }), part(xf(join(...rim, block(0.07, 1.96, 0.18), block(1.96, 0.07, 0.18)), { p: [0.35, 10.35, 3.4] }), timber));
  low.push(part(join(...[[0.75, 2.6, 2.45], [2.5, 5.0, 0.6], [-1.3, 6.9, 1.35]].map(([x, y, z]) => xf(block(0.36, 0.95, 0.4), { p: [x!, y!, z!], r: [0, Math.atan2(x! - 0.3, z!), 0] }))), { c: '#ffb765', glow: 0.8, surf: 'none' }));
  low.push(part(xf(block(1.7, 2.5, 0.22, { y0: 0 }), { p: [-0.55, 0.55, 2.78] }), { c: PAL.leatherDark, surf: 'timber' }), part(join(...[0, 1, 2].map((i) => xf(block(2.4 - i * 0.3, 0.24, 1.0 - i * 0.26, { y0: 0 }), { p: [-0.55, i * 0.2 - 0.08, 3.05] }))), stone(0.6)));
  if (which !== 'all') low.push(...ringStair({ ...MAGE_STAIR, top: MAGE.up, deep: 2.5 }, d));
  if (d) return which === 'low' ? low : which === 'high' ? high : [...low, ...high];
  low.push(...door(1.25, 2.3, [-0.55, 0.58, 2.8], 0, true));
  high.push(part(join(...Array.from({ length: 9 }, (_, i) => { const a = (i / 9) * TAU + 0.2; return tube([[0.5 + Math.sin(a) * 2.0, 7.7, 0.35 + Math.cos(a) * 2.0], [0.42 + Math.sin(a) * 2.75, 8.85, 0.5 + Math.cos(a) * 2.75]], [0.09, 0.12], 5); }), loft([{ y: 11.05, r: 2.9, x: 0.22, z: 0.55 }, { y: 11.25, r: 2.9, x: 0.2, z: 0.55 }], { n: 16 })), timber));
  // Brass rings and slow stones about the bend of the hat.
  const ring = join(...Array.from({ length: 22 }, (_, i) => { const a = (i / 22) * TAU, b = ((i + 1) / 22) * TAU, R = 2.5; return tube([[Math.sin(a) * R, 0, Math.cos(a) * R], [Math.sin(b) * R, 0, Math.cos(b) * R]], [0.05, 0.05], 4); }));
  high.push(part(xf(ring, { r: [0.32, 0, 0.22], p: [0, 14.9, 0] }), { ...brass, sway: () => SPIN_ORBIT }), part(join(...[0, 1, 2, 3, 4].map((i) => { const a = i * 1.257; return xf(loft([{ y: -0.34, r: 0.02 }, { y: 0, r: 0.15 }, { y: 0.34, r: 0.02 }], { n: 5 }), { p: [Math.sin(a) * 3.3, 14.2 + (i % 2) * 1.0, Math.cos(a) * 3.3] }); })), { c: '#9d8cff', glow: 0.85, sway: () => SPIN_ORBIT, surf: 'none' }));
  // Ivy, and a rope with a bucket: he does not like coming down.
  const r = mulberry32(5), ivy: Poly[] = [];
  for (let i = 0; i < 34; i++) { const t = r(), a = 2.3 + Math.sin(t * 9) * 0.5 + (r() - 0.5) * 0.7, y = t * 6.4, R = 2.85 - y * 0.115; ivy.push(xf(rock(r, 0.26 + r() * 0.2, { detail: 0, cuts: 0, rough: 0.3, squash: [1, 1, 0.45] }), { p: [y * 0.08 + Math.sin(a) * R, y, Math.cos(a) * R], r: [0, a, r()] })); }
  low.push(part(join(...ivy), { c: (f) => (f.ny > 0.2 ? PAL.leaf : PAL.leafDark), v: 0.12, surf: 'leaf' }), part(rope([[2.6, 9.0, 1.6], [2.65, 1.4, 1.7]], 0.03), { c: PAL.creamShade, surf: 'cloth' }), part(xf(loft([{ y: 0, r: 0.18 }, { y: 0.34, r: 0.23 }], { n: 9 }), { p: [2.65, 1.06, 1.7] }), plank));
  return which === 'low' ? low : which === 'high' ? high : [...low, ...high];
}

/** The well-spring the town grew round: three basins, green with age, a bronze lark on top. It still runs. */
export function fountain(_v: number, d: Detail): Prop {
  const n = d ? 10 : 20, S = stone(1.4, '#77716a', '#58534c'), out: Prop = [];
  out.push(part(join(loft([{ y: -0.3, r: 2.72 }, { y: 0.14, r: 2.68 }, { y: 0.18, r: 2.4 }], { n, capTop: false }), loft([{ y: 0.14, r: 2.3 }, { y: 0.62, r: 2.24 }, { y: 0.74, r: 2.42 }, { y: 0.9, r: 2.4 }, { y: 0.92, r: 2.02 }, { y: 0.4, r: 1.98 }], { n, capTop: false, capBot: false })), S));
  out.push(part(loft([{ y: 0.7, r: 2.0 }, { y: 0.74, r: 1.99 }], { n, capBot: false }), { ...water, sway: () => LAP }));
  out.push(part(join(loft([{ y: 0, r: 0.62 }, { y: 0.9, r: 0.42 }, { y: 1.55, r: 0.3 }, { y: 1.75, r: 0.5 }, { y: 2.05, r: 1.14 }, { y: 2.2, r: 1.16 }, { y: 2.18, r: 1.0 }, { y: 2.0, r: 0.4 }], { n, capTop: false }), loft([{ y: 1.9, r: 0.24 }, { y: 2.75, r: 0.17 }, { y: 2.95, r: 0.52 }, { y: 3.06, r: 0.54 }, { y: 3.02, r: 0.4 }], { n: d ? 8 : 14 })), { ...S, c: (f) => (f.ny > 0.7 ? '#55604a' : '#6e695e'), surf: 'stone' }));
  out.push(part(join(loft([{ y: 2.1, r: 1.0 }, { y: 2.13, r: 0.98 }], { n, capBot: false }), loft([{ y: 3.0, r: 0.44 }, { y: 3.03, r: 0.43 }], { n: 10, capBot: false })), { ...water, sway: () => LAP }));
  // Falling water: thin sheets that never quite stand still.
  const fall = (a: number, r0: number, r1: number, y0: number, y1: number, w: number): Poly => tube([[Math.sin(a) * r0, y0, Math.cos(a) * r0], [Math.sin(a) * (r0 + r1) * 0.52, y0 - (y0 - y1) * 0.22, Math.cos(a) * (r0 + r1) * 0.52], [Math.sin(a) * r1, y1, Math.cos(a) * r1]], [w, w * 0.75, w * 1.25], d ? 3 : 5);
  out.push(part(join(...Array.from({ length: d ? 4 : 7 }, (_, i) => fall((i / (d ? 4 : 7)) * TAU, 1.12, 1.42, 2.2, 0.72, 0.055)), ...Array.from({ length: d ? 3 : 5 }, (_, i) => fall((i / (d ? 3 : 5)) * TAU + 0.5, 0.5, 0.74, 3.05, 2.1, 0.035))), { ...water, c: '#93a8aa', glow: 0.3, sway: () => RUN }));
  out.push(part(join(...lark(0.95).flatMap((p) => [xf(p, { p: [0, 3.55, 0.02], r: [0, 0, 0.25] }), xf(p, { p: [0, 3.55, -0.02], r: [0, Math.PI, 0.25], s: [-1, 1, 1] })]), loft([{ y: 3.0, r: 0.07 }, { y: 3.42, r: 0.04 }], { n: 6 })), { c: '#5f6d56', v: 0.07, top: 0.24, surf: 'metal' }));
  return out;
}
