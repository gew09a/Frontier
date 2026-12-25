import { mulberry32 } from '@frontier/shared';
import { PAL } from './palette.ts';
import { SPIN_ORBIT } from '../../materials/index.ts';
import { block, cloth, dome, join, loft, tube, xf, type Paint, type Poly, type V3 } from '../../materials/geo/index.ts';
import { brass, crownTeeth, iron, lit, merlons, pennant, plank, quoins, stone, timber, type Detail } from './carpentry.ts';
import { part, type Prop } from './prop.ts';

/** Player-side defences and the great landmarks. Outer faces are +z. */

const CITY = '#877e6d', CITY_SHADE = '#655e51';
const cityStone = (h: number): Paint => stone(h, CITY, CITY_SHADE);
const SPIRE = '#a39c8a', SPIRE_SHADE = '#7f7868';

export function palisade(v: number, d: Detail): Prop {
  const r = mulberry32(v + 60), n = d ? 5 : 11, W = 5, out: Poly[] = [];
  for (let i = 0; i < n; i++) {
    const w = W / n, H = 3.1 + (r() - 0.5) * 0.55, k = (w / 2) * 1.12;
    out.push(xf(loft([{ y: -0.4, r: k }, { y: H - 0.45, r: k * 0.94 }, { y: H, r: 0.02 }], { n: d ? 4 : 6, capBot: false, straight: true }), { p: [-W / 2 + (i + 0.5) * w, 0, (r() - 0.5) * 0.1], r: [(r() - 0.5) * 0.05, r() * 3, (r() - 0.5) * 0.05] }));
  }
  const prop: Prop = [part(join(...out), { ...plank, c: (f) => (f.y > 2.75 ? '#7e6546' : f.g % 5 ? PAL.wood : '#48372a'), fade: [0, 1.4, 0.72] })];
  if (!d) prop.push(part(join(...[0.9, 2.05].map((y) => xf(block(W, 0.19, 0.14), { p: [0, y, -0.28] })), xf(block(W, 0.16, 0.7, { bev: 0.03 }), { p: [0, 1.35, -0.6] }), ...[-1.6, 1.6].map((x) => xf(block(0.14, 1.5, 0.14), { p: [x, 0.6, -0.75], r: [-0.45, 0, 0] }))), timber));
  return prop;
}

/** What hangs in the middle of a gateway at night, `y` metres up, from a chain so long: whoever comes home late sees where the opening is. */
export const gateLamp = (y: number, z: number, chain: number, d: Detail): Prop => { const n = d ? 5 : 8, at: V3 = [0, y, z]; return [
  part(xf(loft([{ y: -0.19, r: 0.15 }, { y: 0.19, r: 0.18 }], { n }), { p: at }), { c: '#ffb457', glow: 1, v: 0.02, surf: 'none' }),
  part(xf(join(loft([{ y: 0.2, r: 0.27 }, { y: 0.44, r: 0.05 }], { n }), loft([{ y: -0.28, r: 0.13 }, { y: -0.2, r: 0.21 }], { n }), ...(d ? [] : [0, 1, 2, 3].map((i) => { const a = i * 1.571 + 0.785; return tube([[Math.sin(a) * 0.19, -0.21, Math.cos(a) * 0.19], [Math.sin(a) * 0.22, 0.21, Math.cos(a) * 0.22]], [0.022, 0.022], 4); })), tube([[0, 0.42, 0], [0, 0.42 + chain, 0]], [0.025, 0.025], 4)), { p: at }), iron),
]; };

/** Two log towers and a fighting deck over a 5.2 m opening. */
export function palisadeGate(_v: number, d: Detail): Prop {
  const out: Prop = [], posts: Poly[] = [];
  for (const s of [-1, 1]) for (const x of d ? [3.1] : [2.78, 3.4]) for (const z of [-0.42, 0.42]) posts.push(xf(loft([{ y: -0.4, r: 0.24 }, { y: 5.6, r: 0.2 }, { y: 6.1, r: 0.03 }], { n: 6, capBot: false, straight: true }), { p: [s * x, 0, z] }));
  posts.push(xf(block(7.4, 0.34, 0.34), { p: [0, 3.75, 0.42] }), xf(block(7.4, 0.34, 0.34), { p: [0, 3.75, -0.42] }));
  out.push(part(join(...posts), { ...timber, c: PAL.wood }));
  out.push(part(xf(block(6.9, 0.2, 1.3), { p: [0, 4.0, 0] }), timber), part(join(...Array.from({ length: d ? 3 : 9 }, (_, i) => xf(loft([{ y: 0, r: 0.2 }, { y: 1.0, r: 0.17 }, { y: 1.3, r: 0.02 }], { n: 5, capBot: false, straight: true }), { p: [-2.4 + i * (4.8 / (d ? 2 : 8)), 4.05, 0.5] }))), plank));
  out.push(...pennant([-3.1, 5.4, 0], 2.6, 1.5, PAL.teal, d), ...pennant([3.1, 5.4, 0], 2.6, 1.5, PAL.crimson, d), ...gateLamp(3.2, 0, 0.35, d));
  if (d) return out;
  // Doors stand open against the posts, well clear of the road.
  for (const s of [-1, 1]) out.push(part(xf(join(...[0, 1, 2, 3].map((i) => xf(block(0.13, 3.3, 0.55, { y0: 0 }), { p: [0, 0.1, i * 0.57 - 0.9] })), xf(block(0.2, 0.2, 2.2), { p: [s * -0.06, 0.8, -0.05] }), xf(block(0.2, 0.2, 2.2), { p: [s * -0.06, 2.6, -0.05] })), { p: [s * 2.82, 0, -1.55] }), { ...plank, c: '#503e30' }));
  out.push(part(xf(dome([[-0.5, -0.62], [0.5, -0.62], [0.7, 0.3], [0, 0.72], [-0.7, 0.3]], [{ s: 1, z: 0 }, { s: 0.86, z: 0.12 }, { s: 0.8, z: 0.07 }], 0.03), { p: [0, 4.75, 0.75] }), { c: (f) => (f.g < 5 ? PAL.brass : f.g < 11 ? PAL.crimson : PAL.wood), v: 0.05 }));
  for (const s of [-1, 1]) out.push(part(xf(join(loft([{ y: -0.2, r: 0.12 }, { y: 0.2, r: 0.14 }], { n: 6 }), loft([{ y: 0.2, r: 0.17 }, { y: 0.36, r: 0.03 }], { n: 6 })), { p: [s * 2.42, 3.25, 0.62] }), { c: (f) => (f.y > 3.44 ? PAL.brassDark : '#ffd98a'), glow: (f) => (f.y > 3.44 ? 0 : 1) }));
  return out;
}

export function stoneWall(v: number, d: Detail): Prop {
  const out: Prop = [part(block(5.02, 4.5, 1.5, { y0: -0.4, tz: 0.88 }), cityStone(4.5))];
  out.push(part(xf(block(5.02, 0.3, 1.66, d ? {} : { bev: 0.06 }), { p: [0, 4.2, 0] }), { c: CITY_SHADE, top: 0.15 }));
  out.push(part(xf(merlons(5, 4.35, 0.58, d, 0.72), {}), cityStone(20)));
  if (d) return out;
  const r = mulberry32(v + 5);
  // A few proud courses and a buttress; one slab in three carries cloth.
  out.push(part(join(...Array.from({ length: 5 }, () => xf(block(0.5 + r() * 0.4, 0.34, 0.14), { p: [(r() - 0.5) * 4.2, 0.5 + r() * 3, 0.72 - 0.03 * r()] }))), { c: CITY, v: 0.1, top: 0.15 }), part(xf(block(0.8, 3.6, 0.7, { y0: -0.3, tz: 0.35 }), { p: [2.1, 0, 0.75] }), cityStone(4)), part(xf(block(5, 0.5, 0.2), { p: [0, 4.6, -0.68] }), cityStone(20)));
  if (v === 1) out.push(part(xf(cloth({ w0: 1.2, w1: 1.15, len: 2.5, cols: 3, rows: 4, hem: (u) => 0.35 * (1 - Math.abs(u)) }), { p: [-0.7, 3.9, 0.92] }), { c: (f) => (f.y > 3.4 ? PAL.brass : PAL.teal), v: 0.06, sway: (_x, y) => (3.9 - y) * 0.025, surf: 'cloth' }));
  return out;
}

export function roundTower(v: number, d: Detail): Prop {
  const roof = ['#33474b', '#533235', '#33474b'][v]!, n = d ? 8 : 18, out: Prop = [];
  out.push(part(loft([{ y: -0.4, r: 2.42 }, { y: 1.2, r: 2.25 }, { y: 7.6, r: 2.02 }, { y: 8.2, r: 2.5 }, { y: 9.1, r: 2.5 }], { n }), cityStone(8)));
  out.push(part(crownTeeth(2.34, 9.1, n, 0.66), cityStone(30)));
  out.push(part(loft([{ y: 9.5, r: 2.3 }, { y: 10.0, r: 2.1 }, { y: 14.2, r: 0.05 }], { n }), { c: roof, v: 0.08, top: 0.16, surf: 'slate' }));
  out.push(...pennant([0, 13.8, 0], 1.9, 1.3, v === 1 ? PAL.teal : PAL.crimson, d));
  out.push(part(join(...[0, 1, 2].map((i) => { const a = i * 2.1 + 0.4; return xf(block(0.34, 1, 0.16), { p: [Math.sin(a) * 2.1, 5.4 + (i % 2) * 0.9, Math.cos(a) * 2.1], r: [0, a, 0] }); })), lit));
  if (!d) out.push(part(loft([{ y: 3.9, r: 2.24 }, { y: 4.2, r: 2.22 }], { n }), { c: CITY_SHADE, top: 0.15 }));
  return out;
}

/** 6 m opening between twin drum towers, arch and gallery above. */
export function stoneGate(_v: number, d: Detail): Prop {
  const out: Prop = [], n = d ? 8 : 16;
  for (const s of [-1, 1]) {
    const x = s * 3.95;
    out.push(part(xf(loft([{ y: -0.4, rx: 0.94, rz: 1.5, sq: 0.55 }, { y: 7.7, rx: 0.86, rz: 1.38, sq: 0.55 }, { y: 8.2, rx: 1.12, rz: 1.66, sq: 0.55 }, { y: 9.0, rx: 1.12, rz: 1.66, sq: 0.55 }], { n }), { p: [x, 0, 0] }), cityStone(8)));
    out.push(part(xf(loft([{ y: 9.0, rx: 1.2, rz: 1.75, sq: 0.4 }, { y: 9.5, rx: 1.05, rz: 1.5, sq: 0.35 }, { y: 13.4, r: 0.05 }], { n }), { p: [x, 0, 0] }), { c: '#533235', v: 0.08, top: 0.16, surf: 'slate' }), ...pennant([x, 13, 0], 2, 1.4, PAL.teal, d));
    out.push(part(join(...[1.42, -1.42].map((z) => xf(block(0.32, 1, 0.14), { p: [x, 5.6, z] }))), lit));
  }
  out.push(...gateLamp(4.1, -0.45, 0.75, d));
  // Gallery and a stepped arch under it. Clear height at the centre is 5 m.
  out.push(part(xf(block(6.4, 2.5, 2.1, { y0: 0 }), { p: [0, 5.2, 0] }), cityStone(12)), part(join(...[-1, 1].map((s) => extrArch(s))), cityStone(6)), part(xf(merlons(6.2, 7.7, 0.8, d, 0.7), {}), cityStone(30)));
  out.push(part(xf(dome([[-0.8, -1], [0.8, -1], [1.1, 0.5], [0, 1.2], [-1.1, 0.5]], [{ s: 1, z: 0 }, { s: 0.86, z: 0.18 }, { s: 0.8, z: 0.1 }], 0.04), { p: [0, 6.5, 1.08] }), { c: (f) => (f.g < 5 ? PAL.brass : f.g < 11 ? PAL.teal : PAL.wood), v: 0.05 }));
  out.push(part(xf(join(loft([{ y: 0, r: 0.34 }, { y: 0.07, r: 0.3 }], { n: 8 }), ...[0, 1, 2, 3, 4].map((i) => { const a = -1.25 + i * 0.625; return xf(block(0.13, 0.09, 0.36, { tx: 0.5 }), { p: [Math.sin(a) * 0.62, 0.03, -Math.cos(a) * 0.62], r: [0, -a, 0] }); })), { r: [Math.PI / 2, 0, 0], p: [0, 6.35, 1.2] }), { c: PAL.cream, v: 0.03 }));
  if (d) return out;
  out.push(part(xf(dome([[-0.8, -1], [0.8, -1], [1.1, 0.5], [0, 1.2], [-1.1, 0.5]], [{ s: 1, z: 0 }, { s: 0.86, z: 0.18 }, { s: 0.8, z: 0.1 }], 0.04), { p: [0, 6.5, -1.08], r: [0, Math.PI, 0] }), { c: (f) => (f.g < 5 ? PAL.brass : f.g < 11 ? PAL.crimson : PAL.wood), v: 0.05 }), part(join(xf(block(3.6, 0.16, 0.3), { p: [0, 5.15, -1.15] }), ...[-1.3, -0.65, 0, 0.65, 1.3].map((x) => xf(loft([{ y: 0, r: 0.16 }, { y: 0.26, r: 0.19 }], { n: 7 }), { p: [x, 5.24, -1.18] }))), plank));
  out.push(part(join(...[-2.4, -1.2, 0, 1.2, 2.4].map((x) => xf(loft([{ y: 4.55 - 0.04 * x * x, r: 0.004 }, { y: 4.95, r: 0.09 }, { y: 5.4, r: 0.09 }], { n: 4 }), { p: [x, 0, 0.5] }))), iron));
  for (const s of [-1, 1]) {
    out.push(part(xf(cloth({ w0: 1.1, w1: 1.05, len: 3.2, cols: 3, rows: 5, hem: (u) => 0.4 * (1 - Math.abs(u)) }), { p: [s * 3.95, 5.0, 1.55] }), { c: (f) => (f.y > 4.5 ? PAL.brass : PAL.crimson), v: 0.06, sway: (_x, y) => (5 - y) * 0.022, surf: 'cloth' }));
    // A town looks at the back of its gate all its life, and has hung something there as well.
    out.push(part(xf(cloth({ w0: 1.0, w1: 0.95, len: 2.5, cols: 3, rows: 4, hem: (u) => 0.3 * (1 - Math.abs(u)) }), { p: [s * 3.95, 5.0, -1.55], r: [0, Math.PI, 0] }), { c: (f) => (f.y > 4.6 ? PAL.brass : PAL.teal), v: 0.06, sway: (_x, y) => (5 - y) * 0.022, surf: 'cloth' }));
    out.push(part(xf(block(0.2, 4.2, 2.6, { y0: 0 }), { p: [s * 2.98, 0.05, -2.0] }), { ...plank, c: '#47362b' }), part(xf(join(block(0.26, 0.22, 2.6, { y0: 0.9 }), block(0.26, 0.22, 2.6, { y0: 3.1 })), { p: [s * 2.98, 0, -2.0] }), iron));
  }
  return out;
}
const extrArch = (s: number): Poly => join(xf(block(0.9, 1.0, 2.0, { y0: 0 }), { p: [s * 2.6, 4.5, 0] }), xf(block(0.75, 0.55, 2.0, { y0: 0 }), { p: [s * 1.85, 4.85, 0] }));

/** Timber lookout on splayed legs. Shared by Towns; Outposts use the scorched variant in horde.ts. */
export function watchtower(_v: number, d: Detail): Prop {
  const out: Prop = [], legs: Poly[] = [];
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) legs.push(tube([[sx * 1.12, -0.4, sz * 1.12], [sx * 0.86, 6, sz * 0.86]], [0.17, 0.14], d ? 4 : 5));
  if (!d) for (let i = 0; i < 4; i++) for (const s of [-1, 1]) for (const y of [0.5, 3.2]) legs.push(xf(xf(block(0.12, 2.9, 0.1, { y0: 0 }), { p: [-s * 0.9, 0, 1.02 - y * 0.03], r: [0, 0, -s * 0.62] }), { p: [0, y, 0], r: [0, (i * Math.PI) / 2, 0] }));
  out.push(part(join(...legs), timber));
  out.push(part(xf(block(2.9, 0.24, 2.9), { p: [0, 6, 0] }), plank));
  out.push(part(join(...[0, 1, 2, 3].map((i) => xf(xf(block(2.9, 0.95, 0.14, { y0: 0 }), { p: [0, 6.1, 1.4] }), { r: [0, (i * Math.PI) / 2, 0] }))), plank));
  out.push(part(join(...[-1, 1].flatMap((x) => [-1, 1].map((z) => xf(block(0.16, 2.3, 0.16, { y0: 0 }), { p: [x * 1.3, 6.1, z * 1.3] })))), timber));
  out.push(part(xf(loft([{ y: 0, r: 2.6 }, { y: 0.24, r: 2.45 }, { y: 2.1, r: 0.05 }], { n: 4 }), { p: [0, 8.25, 0] }), { c: '#533235', v: 0.09, top: 0.18, surf: 'slate' }), ...pennant([0, 10, 0], 1.7, 1.3, PAL.teal, d));
  out.push(part(xf(loft([{ y: 0, r: 0.16 }, { y: 0.34, r: 0.18 }], { n: 6 }), { p: [0, 7.6, 0] }), { c: '#ffd98a', glow: 1 }));
  if (!d) out.push(part(join(...[-0.24, 0.24].map((x) => tube([[x, 0, 1.75], [x, 6.3, 1.25]], [0.05, 0.05], 4)), ...Array.from({ length: 10 }, (_, i) => xf(block(0.5, 0.06, 0.06), { p: [0, 0.4 + i * 0.6, 1.72 - i * 0.048] }))), plank));
  return out;
}

/** City keep: a square mass with four bartizans and one great banner. */
export function keep(v: number, d: Detail): Prop {
  const out: Prop = [], roof = v ? '#533235' : '#33474b';
  out.push(part(block(12, 2.2, 12, { y0: -0.4, tx: 0.95, tz: 0.95, ...(d ? {} : { bev: 0.12 }) }), cityStone(3)));
  out.push(part(block(11, 12.4, 11, { y0: 1.6, tx: 0.96, tz: 0.96 }), cityStone(12)));
  out.push(part(xf(block(11.4, 0.7, 11.4, d ? {} : { bev: 0.14 }), { p: [0, 14, 0] }), { c: CITY_SHADE, top: 0.15 }));
  out.push(part(join(...[0, 1, 2, 3].map((i) => xf(merlons(9, 14.3, 5.2, d, 0.95), { r: [0, (i * Math.PI) / 2, 0] }))), cityStone(40)));
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) {
    const p: V3 = [sx * 5.0, 0, sz * 5.0], tall = sx < 0 && sz < 0 ? 5 : 0;
    out.push(part(xf(loft([{ y: 8.2, r: 0.3 }, { y: 9.6, r: 1.45 }, { y: 16 + tall, r: 1.4 }, { y: 16.4 + tall, r: 1.72 }, { y: 17 + tall, r: 1.72 }], { n: 8 }), { p }), cityStone(12)), part(xf(loft([{ y: 17 + tall, r: 1.9 }, { y: 17.4 + tall, r: 1.65 }, { y: 21 + tall, r: 0.05 }], { n: 8 }), { p }), { c: roof, v: 0.08, top: 0.16, surf: 'slate' }));
    out.push(part(xf(block(0.3, 1, 3.0), { p: [p[0], 12.6, p[2]] }), lit), ...pennant([p[0], 20.7 + tall, p[2]], 2, 1.6, v ? PAL.teal : PAL.crimson, d));
  }
  // Inner donjon steps up again so the outline is a pyramid, not a box.
  out.push(part(block(6, 5.6, 6, { y0: 14, tx: 0.94, tz: 0.94 }), cityStone(30)), part(xf(loft([{ y: 0, r: 4.9 }, { y: 0.5, r: 4.4 }, { y: 4.6, r: 0.1 }], { n: 4 }), { p: [0, 19.5, 0] }), { c: roof, v: 0.07, top: 0.16, surf: 'slate' }));
  const win: Poly[] = [];
  for (const s of [-1, 1]) for (const x of [-2.6, 0, 2.6]) for (const y of [6.2, 10.4]) { win.push(xf(block(0.72, 1.6, 0.16), { p: [x, y, s * 5.42] })); win.push(xf(block(0.16, 1.6, 0.72), { p: [s * 5.42, y, x] })); }
  win.push(xf(block(1.1, 1.8, 0.16), { p: [0, 17, 2.98] }));
  out.push(part(join(...win), lit));
  out.push(part(xf(cloth({ w0: 2.2, w1: 2.1, len: 5.4, cols: 4, rows: 6, hem: (u) => 0.7 * (1 - Math.abs(u)) }), { p: [0, 13.4, 5.7] }), { c: (f) => (f.y > 12.7 || f.y < 8.6 ? PAL.brass : v ? PAL.teal : PAL.crimson), v: 0.06, sway: (_x, y) => (13.4 - y) * 0.014, surf: 'cloth' }));
  out.push(part(xf(block(2.6, 3.8, 0.4, { y0: 0 }), { p: [0, 0.6, 5.6] }), { c: PAL.leatherDark, v: 0.06 }));
  if (d) return out;
  out.push(part(join(xf(block(3.6, 0.6, 0.7, { bev: 0.1 }), { p: [0, 4.6, 5.6] }), ...[-1, 1].map((s) => xf(block(0.6, 4.4, 0.7, { y0: 0, bev: 0.06 }), { p: [s * 1.55, 0.2, 5.6] })), ...[0, 1, 2].map((i) => block(4.4 - i * 0.6, 0.22, 1.2 - i * 0.34, { y0: i * 0.22 })).map((q) => xf(q, { p: [0, 0, 6.05] }))), cityStone(6)), part(quoins(10.9, 11, 10.9, 2), { c: CITY_SHADE, v: 0.07 }));
  return out;
}

/** The Metropolis landmark: white stone needle, three galleries, a beacon that burns over the whole map. */
export function grandSpire(_v: number, d: Detail): Prop {
  const n = d ? 8 : 16, out: Prop = [], S: Paint = { v: 0.05, top: 0.12, c: (f) => (f.g % 2 ? SPIRE : SPIRE_SHADE), fade: [-0.4, 9, 0.7], surf: 'brick' };
  out.push(part(loft([{ y: -0.4, r: 6.4 }, { y: 1.6, r: 6.1 }, { y: 1.7, r: 5.2 }, { y: 9, r: 4.4 }, { y: 9.2, r: 5.2 }, { y: 10, r: 5.2 }], { n }), S));
  out.push(part(loft([{ y: 10, r: 3.7 }, { y: 19, r: 3.0 }, { y: 19.2, r: 3.8 }, { y: 20, r: 3.8 }], { n }), S), part(loft([{ y: 20, r: 2.6 }, { y: 28.5, r: 2.0 }, { y: 28.8, r: 2.9 }, { y: 29.6, r: 2.9 }], { n }), S));
  out.push(part(join(crownTeeth(5.0, 10, d ? 8 : 16, 0.8), crownTeeth(3.65, 20, d ? 8 : 12, 0.7), crownTeeth(2.75, 29.6, 8, 0.6)), { c: SPIRE, v: 0.05 }));
  // Flying buttresses with their own pinnacles.
  for (let i = 0; i < 4; i++) {
    const a = (i / 4) * 6.283 + 0.39, X = Math.sin(a), Z = Math.cos(a), at = (r: number, y: number): V3 => [X * r, y, Z * r];
    out.push(part(join(xf(loft([{ y: -0.4, r: 1.15 }, { y: 11, r: 0.85 }, { y: 11.4, r: 1.1 }], { n: 6 }), { p: at(5.6, 0) }), tube([at(5.4, 10), at(4.4, 14.5), at(3.0, 17.5)], [0.6, 0.5, 0.45], 5)), S), part(xf(loft([{ y: 0, r: 1.25 }, { y: 0.4, r: 1.05 }, { y: 5, r: 0.04 }], { n: 6 }), { p: at(5.6, 11.4) }), { c: '#33474b', v: 0.08, top: 0.16, surf: 'slate' }), ...pennant(at(5.6, 16), 1.8, 1.6, PAL.crimson, d));
  }
  out.push(part(loft([{ y: 29.8, r: 2.35 }, { y: 30.6, r: 2.0 }, { y: 36, r: 0.95 }], { n }), { c: '#33474b', v: 0.07, top: 0.16, surf: 'slate' }), part(loft([{ y: 36, r: 1.25 }, { y: 36.4, r: 1.25 }, { y: 36.6, r: 0.5 }, { y: 38, r: 0.35 }], { n }), brass));
  out.push(part(join(...[0, 1, 2, 3].map((i) => { const a = i * 1.571; return tube([[Math.sin(a) * 0.5, 36.6, Math.cos(a) * 0.5], [Math.sin(a) * 1.9, 39, Math.cos(a) * 1.9], [Math.sin(a) * 1.5, 42, Math.cos(a) * 1.5], [Math.sin(a) * 0.35, 44.5, Math.cos(a) * 0.35]], [0.26, 0.24, 0.2, 0.03], 5); })), brass));
  out.push(part(loft([{ y: 37.9, r: 0.02 }, { y: 40.0, r: 1.05 }, { y: 40.8, r: 1.0 }, { y: 43.6, r: 0.02 }], { n: 6 }), { c: (f) => (f.g % 2 ? '#b6fff0' : '#7fe6d6'), glow: 1, v: 0.06 }));
  out.push(part(join(...Array.from({ length: 8 }, (_, i) => { const a = i * 0.785, k = i % 2; return xf(loft([{ y: -0.9, r: 0.02 }, { y: 0, r: 0.24 }, { y: 0.9, r: 0.02 }], { n: 4 }), { p: [Math.sin(a) * 3.4, 40.2 + k * 0.9, Math.cos(a) * 3.4], r: [0, a, 0.3] }); })), { c: '#ffe7a8', glow: 0.9, sway: () => SPIN_ORBIT }));
  const win: Poly[] = [];
  for (let i = 0; i < 8; i++) { const a = (i / 8) * 6.283 + Math.PI / 8 * 0, X = Math.sin(a), Z = Math.cos(a); for (const [r, y, h] of [[4.75, 5.6, 2.6], [3.36, 14.4, 2.4], [2.32, 24.4, 2.2]] as const) if (!d || i % 2 === 0) win.push(xf(block(0.7, h, 0.5), { p: [X * r * 0.97, y, Z * r * 0.97], r: [0, a, 0] })); }
  out.push(part(join(...win), lit));
  if (!d) out.push(part(join(xf(block(2.2, 3.4, 0.5, { y0: 0 }), { p: [0, 1.5, 4.9] })), { c: PAL.leatherDark }), part(join(...[0, 1, 2].map((i) => xf(block(4 - i * 0.7, 0.5, 1.6 - i * 0.4, { y0: 0 }), { p: [0, i * 0.5, 5.9] }))), S), part(loft([{ y: 1.55, r: 5.3 }, { y: 1.95, r: 5.25 }], { n }), brass));
  return out;
}

export function townBanner(v: number, d: Detail): Prop {
  const c = v ? PAL.crimson : PAL.teal, h = 4.4;
  const out: Prop = [part(join(loft([{ y: -0.3, r: 0.1 }, { y: h, r: 0.06 }], { n: 6 }), tube([[-0.62, h - 0.3, 0.06], [0.62, h - 0.3, 0.06]], [0.045, 0.045], 4)), timber), part(xf(loft([{ y: 0, r: 0.07 }, { y: 0.12, r: 0.13 }, { y: 0.42, r: 0.01 }], { n: 5 }), { p: [0, h, 0] }), brass)];
  out.push(part(xf(cloth({ w0: 1.05, w1: 0.98, len: 2.3, cols: d ? 2 : 5, rows: d ? 3 : 6, thick: 0.03, pleat: 0.02, hem: (u) => 0.32 * (1 - Math.abs(u)) }), { p: [0, h - 0.32, 0.1] }), { c: (f) => (f.y > h - 0.75 || f.y < h - 2.5 ? PAL.brass : c), v: 0.06, sway: (_x, y) => Math.max(0, h - 0.32 - y) ** 1.3 * 0.09, surf: 'cloth' }));
  if (!d) for (const z of [0.125, 0.05]) out.push(part(xf(dome([[0, -0.42], [0.34, 0], [0, 0.42], [-0.34, 0]], [{ s: 1, z: 0 }, { s: 0.6, z: 0.008 }], 0.004), { p: [0, h - 1.4, z] }), { c: PAL.cream, sway: () => 0.09 }));
  return out;
}

