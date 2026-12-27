import { mulberry32 } from '@frontier/shared';
import { block, clump, join, loft, rock, warp, xf, type Paint, type Poly, type V3 } from '../../../materials/geo/index.ts';
import { iron, moved, type Detail } from '../carpentry.ts';
import { vine } from '../curve.ts';
import { part, type Prop } from '../prop.ts';

/**
 * The Hollow Heart: the oldest tree of the wood, ninety paces round, with a crack at its root that has been made wide enough
 * for a cart. It is still trying: on three of its limbs there are leaves. What shines out of the bark is leaving.
 * Stands on the walls of shared/src/dungeons/fronts.ts; the crack is at the origin and looks along +z.
 */
const TAU = Math.PI * 2, MID = -10.6;
const bark: Paint = { c: (f) => (f.g % 5 === 0 ? '#4b3f31' : f.g % 3 ? '#5c4c3a' : '#66553f'), v: 0.09, top: 0.16, fade: [-0.5, 5, 0.55], surf: 'bark' };
const sawn: Paint = { c: (f) => (f.g % 4 === 0 ? '#a58350' : '#8f6f42'), v: 0.09, top: 0.12, surf: 'timber' };
const resin: Paint = { c: (f) => (f.g % 2 ? '#e09a30' : '#ffbe52'), v: 0.1, top: 0.08, glow: 0.62, surf: 'none' };
const DARK: Paint = { c: '#0a0704', v: 0, top: 0, surf: 'none' };

export function heartFront(_v = 0, d: Detail = 0): Prop {
  const q = mulberry32(300), out: Prop = [], n = d ? 16 : 30;
  // The trunk: buttresses as deep as a room, and a bite taken out of it where one goes in.
  const rings = [[-1.2, 11.2], [0.6, 10.4], [2.6, 9.4], [5.5, 8.5], [9, 7.9], [13, 7.4], [17, 7.2], [20.5, 7.6], [22.5, 6.6], [23.6, 3.2]] as const;
  const flute = (a: number, y: number): number => 1 + (0.1 * Math.max(0, 1 - y / 14) + 0.035) * Math.sin(a * 9 + 0.6) + 0.045 * Math.sin(a * 4 + y * 0.13) + 0.02 * Math.sin(a * 17 - y * 0.5);
  out.push(part(warp(loft(rings.map(([y, r]) => ({ y, r })), { n: n * 2 }), (x, y, z) => {
    const a = Math.atan2(x, z), k = flute(a, y), wide = Math.max(0, 1 - Math.max(0, y) / 8.2), bite = Math.max(0, 1 - Math.abs(a) / (0.05 + 0.15 * wide)) * Math.min(1, wide * 3);
    return [x * k + 0.5 * Math.sin(y * 0.12), y, z * k * (1 - 0.3 * bite) + MID];
  }), bark));
  out.push(part(join(xf(block(3.0, 7.4, 0.2, { y0: -0.4, tx: 0.16 }), { p: [0, 0, -1.9] }), xf(block(2.5, 3.6, 0.2, { y0: -0.3 }), { p: [0, 0, -1.2] })), DARK));
  // The lips of the crack, and roots that go off under the road.
  out.push(part(join(...[-1, 1].map((s) => vine([[s * 2.6, -0.8, 0.5], [s * 2.15, 1.8, 0.1], [s * 1.5, 4.6, -0.7], [s * 0.2, 7.9, -1.9]], [1.05, 0.8, 0.6, 0.3], d ? 6 : 9, d ? 2 : 4)), ...Array.from({ length: d ? 5 : 9 }, (_, i) => { const a = 0.62 + (i / 9) * 5.1, l = 14 + q() * 4.5; return vine([[Math.sin(a) * 8, 2.6 + q() * 1.4, MID + Math.cos(a) * 8], [Math.sin(a) * 11, 0.9, MID + Math.cos(a) * 11], [Math.sin(a + 0.16) * l, -0.7, MID + Math.cos(a + 0.16) * l]], [1.5, 1.05, 0.25], d ? 5 : 7, d ? 2 : 3); })), bark));
  // Limbs as thick as other trees. Most have nothing left on them.
  const limbs: Poly[] = [], leaves: Poly[] = [], ends: V3[] = [];
  for (let i = 0; i < 9; i++) {
    const a = (i / 9) * TAU + q() * 0.4, y = 15 + q() * 6.5, l = 6 + q() * 6.5, up = 3 + q() * 5, s = Math.sin(a), c = Math.cos(a), at = (r: number, h: number, t = 0): V3 => [Math.sin(a + t) * r, h, MID + Math.cos(a + t) * r];
    limbs.push(vine([[s * 5, y, MID + c * 5], at(7.6 + l * 0.35, y + up * 0.3), at(7.6 + l * 0.75, y + up * 0.62, 0.16), at(7.6 + l, y + up, 0.24)], [1.35, 0.95, 0.5, 0.12], d ? 5 : 7, d ? 2 : 4));
    if (!d) for (const [t, k] of [[0.45, -0.5], [0.7, 0.55]] as const) limbs.push(vine([at(7.6 + l * t, y + up * t * 0.85, 0.1), at(7.6 + l * (t + 0.2), y + up * t + 1.6, k * 0.4), at(7.6 + l * (t + 0.36), y + up * t + 2.3 + q(), k * 0.62)], [0.42, 0.24, 0.05], 5, 3));
    if (i % 3 === 0) ends.push(at(7.6 + l * 0.8, y + up * 0.9 + 0.8, 0.2));
  }
  out.push(part(join(...limbs), bark));
  for (const e of ends) for (let k = 0; k < (d ? 2 : 4); k++) leaves.push(clump(q, 'broadleaf', [e[0] + (q() - 0.5) * 4, e[1] + (q() - 0.3) * 2, e[2] + (q() - 0.5) * 4], [2.4, 1.5, 2.4], d ? 12 : 26, 1.15));
  out.push(part(join(...leaves), { c: (f) => (f.g % 3 ? '#8f8a3a' : '#b0872f'), v: 0.14, top: 0.2, surf: 'leaf', sway: (_x, y) => 0.05 + Math.max(0, y - 15) * 0.004 }));
  // It bleeds where it has been cut, and one sees it from the road at night.
  out.push(part(join(...[[0.42, 5.2, 2.6], [-0.5, 7.6, 3.4], [0.78, 9.4, 2.2], [-0.95, 4.2, 1.9], [0.2, 11.6, 3.0]].map(([a, y, l]) => { const r = (h: number): number => (8.9 - h * 0.08) * flute(a!, h) + 0.02, p = (h: number, t = 0): V3 => [Math.sin(a! + t) * r(h) + 0.5 * Math.sin(h * 0.12), h, MID + Math.cos(a! + t) * r(h)]; return join(vine([p(y! + 0.3), p(y! - l! * 0.4, 0.02), p(y! - l!, -0.01)], [0.12, 0.3, 0.1], 6, 3), xf(rock(q, 0.3, { detail: 1, cuts: 0, squash: [0.8, 1.2, 0.7] }), { p: p(y! - l! - 0.1) })); })), resin));
  // The Company's part: props under the lip, a head over them, a lamp, and a road of planks for what is carried out.
  out.push(part(join(...[-1, 1].map((s) => xf(block(0.3, 3.7, 0.32, { y0: -0.2, bev: 0.03 }), { p: [s * 1.4, 0, 0.35], r: [0, 0, s * -0.03] })), xf(block(3.5, 0.34, 0.36, { bev: 0.03 }), { p: [0, 3.6, 0.35], r: [0, 0, 0.02] }), xf(block(2.0, 0.74, 0.07, { bev: 0.02 }), { p: [0, 4.25, 0.5], r: [0.06, 0, -0.03] }), ...Array.from({ length: d ? 5 : 10 }, (_, i) => xf(block(2.7 + q() * 0.3, 0.1, d ? 0.95 : 0.46, { bev: 0.015 }), { p: [(q() - 0.5) * 0.14, 0.05, 0.4 + i * (d ? 1.06 : 0.53)], r: [0, (q() - 0.5) * 0.06, 0] }))), sawn));
  out.push(part(join(...[[-0.55, 0.12, 0.7], [0.5, 0.12, 0.6], [-0.2, -0.14, 1.1]].map(([x, y, w]) => xf(block(w!, 0.07, 0.02), { p: [x!, 4.25 + y!, 0.55], r: [0.06, 0, -0.03] }))), { c: '#2b2018', v: 0, surf: 'none' }));
  out.push(part(xf(loft([{ y: 0, r: 0.09 }, { y: 0.06, r: 0.13 }, { y: 0.3, r: 0.12 }, { y: 0.4, r: 0.03 }], { n: 8 }), { p: [1.1, 2.85, 0.62] }), { c: '#ffbc58', glow: 0.95, v: 0, top: 0, surf: 'none' }));
  const front = moved(out, {});
  if (d) return front;
  // What waits to be fetched, and the hose that all of it came out of.
  const barrel = (x: number, z: number, lie = 0): Poly => xf(loft([{ y: 0, r: 0.38 }, { y: 0.3, r: 0.45 }, { y: 0.75, r: 0.45 }, { y: 1.05, r: 0.38 }], { n: 13 }), lie ? { r: [Math.PI / 2, lie, 0], p: [x, 0.42, z] } : { p: [x, 0, z] }), hoop = (x: number, z: number): Poly[] => [0.2, 0.84].map((y) => xf(loft([{ y: -0.04, r: 0.445 }, { y: 0.04, r: 0.445 }], { n: 13, capTop: false, capBot: false }), { p: [x, y, z] }));
  front.push(part(join(barrel(3.4, 2.2), barrel(4.3, 2.0), barrel(3.9, 3.0), barrel(-3.7, 2.7, 0.5)), sawn), part(join(...hoop(3.4, 2.2), ...hoop(4.3, 2.0), ...hoop(3.9, 3.0)), iron));
  front.push(part(vine([[-0.9, 0.18, -0.6], [-1.1, 0.16, 1.6], [-2.4, 0.12, 2.4], [-2.8, 0.12, 4.2], [-1.6, 0.12, 5.4], [-2.6, 0.12, 6.6]], [0.13, 0.13, 0.13, 0.13, 0.13, 0.13], 7, 4), { c: '#3f3424', v: 0.08, surf: 'cloth' }), part(xf(loft([{ y: 0, r: 0.5 }, { y: 0.02, r: 0.36 }], { n: 11 }), { p: [-2.7, 0.03, 6.9] }), resin));
  return front;
}
