import { mulberry32 } from '@frontier/shared';
import { block, cloth, join, loft, rock, tube, warp, xf, type Paint, type Poly, type V3 } from '../../../materials/geo/index.ts';
import type { Detail } from '../carpentry.ts';
import { part, type Prop } from '../prop.ts';

/**
 * Silkfall from the shore: a cleft in a bluff, and what used to be a waterfall, hung with silk from the lip to the ground and
 * parted in the middle like the curtains of a bed. Everything in front of it is clean, folded, and in rows by size.
 * Stands on the walls of shared/src/dungeons/fronts.ts; the way in is at the origin and looks along +z.
 */
const TAU = Math.PI * 2;
const crag: Paint = { c: (f) => (f.g % 4 === 0 ? '#51554f' : f.g % 3 ? '#62665d' : '#6f7267'), v: 0.06, top: 0.16, surf: 'stone', fade: [-0.5, 4.5, 0.6] };
const SILK: Paint = { c: '#bcc3bf', v: 0.02, top: 0.04, glow: 0.1, surf: 'cloth' }, LIT: Paint = { c: '#c2d0cb', v: 0.02, top: 0, glow: 0.3, surf: 'cloth' };

/** A buttress of the bluff: beds of rock one on the other, each pushed a little out of line, narrower the higher they lie. */
function buttress(q: () => number, w: number, h: number, deep: number, d: Detail): Poly {
  const out: Poly[] = [];
  for (let y = -1, i = 0; y < h - 0.6; i++) {
    const tall = d ? h + 1 : 1.5 + q() * 2.1, t = Math.max(0, y) / h, k = 1 - 0.42 * t, high = Math.min(tall, h - y);
    out.push(xf(warp(block(w * k * (0.92 + q() * 0.18), high + 0.12, deep * k * (0.9 + q() * 0.2), { y0: 0, n: d ? 1 : 2, tx: 0.93, tz: 0.9, bev: 0.16 }), (px, py, pz) => [px + 0.16 * Math.sin(py * 1.7 + pz * 1.1 + i), py + 0.12 * Math.sin(px * 1.4 + i * 2), pz + 0.18 * Math.sin(px * 1.2 + py * 0.9 + i * 3)]), { p: [(q() - 0.5) * 0.5, y, (q() - 0.5) * 0.45], r: [(q() - 0.5) * 0.05, (q() - 0.5) * 0.22, (q() - 0.5) * 0.06] }));
    y += high;
  }
  return join(...out);
}
/** Somebody, hung up. Bands across, a knot on top, and as straight as a plumb line. */
function patient(len: number, wide: number): { body: Poly; bands: Poly } {
  return {
    body: loft([{ y: -len, r: 0.03 }, { y: -len * 0.93, r: wide * 0.5 }, { y: -len * 0.62, rx: wide * 0.94, rz: wide * 0.8 }, { y: -len * 0.34, rx: wide, rz: wide * 0.84 }, { y: -len * 0.16, r: wide * 0.62 }, { y: -len * 0.07, r: wide * 0.5 }, { y: 0, r: 0.05 }], { n: 10 }),
    bands: join(...[0.24, 0.4, 0.56, 0.72].map((t, i) => xf(loft([{ y: -0.035, rx: wide * 0.99, rz: wide * 0.85 }, { y: 0.035, rx: wide * 0.99, rz: wide * 0.85 }], { n: 10 }), { p: [0, -len * t, 0], r: [0, 0, (i % 2 ? 1 : -1) * 0.1], s: t > 0.6 ? 0.86 : 1 }))),
  };
}

export function silkFront(_v = 0, d: Detail = 0): Prop {
  const q = mulberry32(19), out: Prop = [];
  const at = (p: Poly, x: number, z: number, yaw = 0, lean = 0): Poly => xf(p, { p: [x, 0, z], r: [0, yaw, lean] });
  // The bluff. Lower and nearer on both sides, highest where the water comes over.
  const rockOf = (w: number, h: number, deep: number): Poly => buttress(q, w, h, deep, d);
  out.push(part(join(
    at(rockOf(5.2, 11.5, 5), -4.7, -2.8, 0.1), at(rockOf(5.4, 10.2, 5.2), 4.8, -2.9, -0.16), at(rockOf(6, 13.6, 4.4), 0.3, -5.6, 0.05), at(rockOf(5, 7.8, 5.4), -8.6, -3.8, 0.4), at(rockOf(5.2, 7, 5), 8.8, -4.2, -0.42), at(rockOf(3.4, 9.4, 3.6), -2.9, -6.4, 0.5), at(rockOf(3.6, 8.4, 3.4), 3.6, -6.2, -0.4),
    ...(d ? [] : [at(rockOf(3, 4.4, 3), -7.3, -0.5, 0.7), at(rockOf(2.8, 3.2, 3), 7.5, -0.6, -0.6), xf(warp(block(3.6, 1.2, 2.6, { bev: 0.2, n: 2 }), (x, y, z) => [x, y + 0.2 * Math.sin(x * 1.6), z + 0.15 * Math.cos(x * 2)]), { p: [0, 6.2, -1.2], r: [0.12, 0.05, 0.03] })]),
  ), crag));
  // What is behind is not dark. That is the first thing one notices.
  out.push(part(xf(block(2.6, 5.4, 0.1, { y0: -0.2 }), { p: [0, 0, -1.9] }), { c: '#5f7f78', glow: 0.5, v: 0, top: 0, surf: 'none' }), part(join(...[0, 1, 2].map((i) => xf(loft([{ y: 0, rx: 1 - i * 0.26, rz: 0.02 }, { y: 2.2, rx: 0.84 - i * 0.24, rz: 0.02 }, { y: 4.2 - i * 0.5, rx: 0.34 - i * 0.08, rz: 0.02 }, { y: 4.7 - i * 0.6, rx: 0.02, rz: 0.01 }], { n: 12 }), { p: [0.05, 0, -1.82 + i * 0.03] }))), { c: (f) => (f.y > 2.4 ? '#7fa9a0' : '#a3c9bd'), glow: 0.55, v: 0, top: 0, surf: 'none' }));
  // Sheet behind sheet, from the lip down; the nearest ones drawn aside.
  const hang = (w: number, len: number, x: number, y: number, z: number, o: { pleat?: number; w1?: number; yaw?: number; lean?: number } = {}): Poly => xf(warp(cloth({ w0: w, w1: o.w1 ?? w * 1.05, len, cols: d ? 3 : Math.max(5, Math.round(w * 3)), rows: d ? 2 : 6, pleat: o.pleat ?? 0.09, belly: 0.3, thick: 0.03, hem: (u) => 0.12 * Math.sin(u * 5) }), (px, py, pz) => [px, py + 0.3 * Math.cos((px / w) * TAU * 2) * Math.max(0, 1 + py / len) ** 2, pz]), { p: [x, y, z - 0.1 * len], r: [-0.1, o.yaw ?? 0, o.lean ?? 0] });
  out.push(part(join(hang(4.4, 8.4, -2.9, 9.3, -0.5, { w1: 3.2, yaw: 0.16 }), hang(4.2, 7.6, 3.1, 8.6, -0.55, { w1: 3.0, yaw: -0.18 }), hang(2.6, 5.4, 0, 11.6, -1.5, { pleat: 0.05 })), LIT));
  out.push(part(join(hang(2.3, 8.2, -2.5, 8.3, 0.12, { w1: 0.72, pleat: 0.16, lean: 0.075 }), hang(2.3, 7.8, 2.55, 7.9, 0.08, { w1: 0.68, pleat: 0.16, lean: -0.08 }), hang(3.0, 5.2, -7.4, 6.6, 0.5, { yaw: 0.5 }), hang(2.8, 4.6, 7.7, 5.8, 0.4, { yaw: -0.5 })), SILK));
  // Cords that tie them back, and the threads everything hangs on.
  const threads: Poly[] = [];
  // Seven, no two of a length, and none across the door.
  if (!d) for (const [x, top, z] of [[-6.1, 7.2, 2.3], [-4.9, 8.6, 1.9], [-3.1, 9.2, 2.6], [2.9, 8.8, 2.4], [3.9, 7.9, 1.7], [6.6, 6.4, 2.2], [7.4, 5.2, 1.6]] as const) threads.push(tube([[x * 0.8, top, -0.7], [x * 0.93, top * 0.46, z * 0.45], [x, 0, z]], [0.011, 0.009, 0.011], 3));
  threads.push(tube([[-1.55, 2.7, 0.24], [-2.05, 2.55, 0.42], [-2.6, 2.75, 0.2]], [0.06, 0.075, 0.06], 6), tube([[1.55, 2.6, 0.22], [2.05, 2.45, 0.42], [2.6, 2.65, 0.2]], [0.05, 0.06, 0.05], 6));
  out.push(part(join(...threads), { c: '#dfe4dc', v: 0, top: 0, glow: 0.2, surf: 'none' }));
  // The water still comes, a thread at a time, and stands before the door as if it had been told to.
  out.push(part(join(...[-0.95, -0.4, 0.35, 0.9].map((x, i) => tube([[x, 11.4, -1.35], [x * 1.1, 6, -1.0 + i * 0.05], [x * 1.25, 0.05, -0.75]], [0.03, 0.05, 0.07], 4))), { c: '#bfe0dd', v: 0, top: 0, glow: 0.5, surf: 'none' }));
  out.push(part(warp(loft([{ y: -0.12, r: 2.3 }, { y: 0.05, r: 2.2 }, { y: 0.052, r: 0.2 }], { n: 18 }), (x, y, z) => [x * (1.7 + 0.18 * Math.sin(z * 2)), y, z * (0.62 + 0.1 * Math.cos(x * 1.4))]), { c: '#2d4a4a', v: 0.02, top: 0, glow: 0.06, surf: 'none' }));
  if (d) return out;
  // Stepping stones to the door.
  out.push(part(join(...[0.2, 1.2, 2.2, 3.3].map((z, i) => xf(rock(q, 0.62, { cuts: 4, squash: [1.25, 0.24, 0.85] }), { p: [i % 2 ? 0.2 : -0.18, 0.1, z], r: [0, i, 0] }))), { c: '#80847a', v: 0.05, top: 0.2, surf: 'stone' }));
  // By length of stay.
  const row = ([[-6.6, 2.0, 0.44], [-5.55, 1.82, 0.4], [-4.6, 1.62, 0.37], [-3.75, 1.36, 0.31]] as const).map(([x, len, wide]) => ({ x, ...patient(len, wide) })), y = 4.5, z = 1.45;
  out.push(part(join(tube([[-7.7, 5.2, 0.2], [-6.6, y + 0.32, z], [-3.7, y + 0.3, z], [-2.7, 5.3, 0.1]], [0.035, 0.035, 0.035, 0.035], 5), ...row.map((b) => tube([[b.x, y + 0.32, z], [b.x, y, z]], [0.02, 0.02], 4))), SILK));
  out.push(part(join(...row.map((b) => xf(b.body, { p: [b.x, y, z] }))), { c: '#b5b6a8', v: 0.03, top: 0.06, surf: 'cloth' }), part(join(...row.map((b) => xf(b.bands, { p: [b.x, y, z] }))), { c: '#d8dbd0', v: 0.02, top: 0.04, surf: 'cloth' }));
  // Washed, dried, and folded at the corners.
  const linen = (x: number, zz: number, n: number, k: number): Poly => join(...Array.from({ length: n }, (_, i) => xf(block(0.62 * k, 0.085, 0.46 * k, { bev: 0.03 }), { p: [x, 0.5 + i * 0.088, zz], r: [0, 0.3 + (i % 2) * 0.02, 0] })));
  out.push(part(xf(rock(q, 1.15, { cuts: 6, squash: [1.7, 0.42, 0.8] }), { p: [5.3, 0.12, 1.9], r: [0, 0.28, 0] }), crag), part(join(linen(4.5, 2.05, 6, 1), linen(5.3, 1.9, 4, 1), linen(6.05, 1.75, 2, 0.8)), { c: (f) => (Math.floor(f.g / 6) % 2 ? '#d5d6cb' : '#c5c7bb'), v: 0.02, top: 0.05, surf: 'cloth' }));
  // The lamp at the door. It is trimmed.
  const lamp: V3 = [2.2, 3.1, 0.95];
  out.push(part(join(tube([[2.35, 4.6, 0.2], [2.3, 4.0, 0.7], [lamp[0], 3.45, lamp[2]]], [0.02, 0.02, 0.02], 4), ...[-0.14, 0.14].map((dy) => xf(loft([{ y: 0, r: 0.13 }, { y: 0.05, r: 0.13 }], { n: 8 }), { p: [lamp[0], lamp[1] + dy, lamp[2]] }))), { c: '#4d4a40', v: 0.05, surf: 'metal' }), part(xf(loft([{ y: -0.1, r: 0.07 }, { y: 0.02, r: 0.1 }, { y: 0.12, r: 0.05 }], { n: 8 }), { p: lamp }), { c: '#ffd89a', glow: 1, v: 0, top: 0, surf: 'none' }));
  return out;
}
