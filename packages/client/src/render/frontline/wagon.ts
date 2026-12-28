import { block, join, loft, tube, xf, type Paint, type Poly, type V3 } from '../materials/geo/index.ts';
import type { Detail } from '../env/kit/carpentry.ts';
import { IRON, ROPE, SAWN, TAU, sheet } from '../env/kit/host/parts.ts';
import { part, type Prop } from '../env/kit/prop.ts';

/**
 * The wagon everything comes on: through the portal, to the next node, and back for more. Four wheels, a pole towards +z for two oxen.
 * `load`: 0 bare boards, 1 half, 2 all of it, under a tilt. Its wheels are a word of their own, because they roll (team.ts).
 */
const OAK: Paint = { ...SAWN, c: (f) => (f.g % 6 === 1 ? '#8a6c48' : f.g % 6 === 4 ? '#665036' : '#775d40') }, TILT: Paint = { c: (f) => (f.g % 9 === 3 ? '#b9ab8b' : '#cbbf9f'), v: 0.05, top: 0.08, surf: 'cloth' }, SACK: Paint = { c: (f) => (f.g % 5 ? '#9a8558' : '#82704a'), v: 0.08, surf: 'cloth' };
/** Axles, metres from its middle; radius of its wheels. */
export const WHEELS: readonly { x: number; z: number; r: number }[] = [-1, 1].flatMap((s) => [{ x: s * 1.02, z: -1.25, r: 0.7 }, { x: s * 1.0, z: 1.2, r: 0.58 }]);
const DECK = 0.98, LONG = 3.9, BACK = -2.05;

/** `yoked`: with the long pole and the yoke, for whoever has oxen before it. One that stands has its pole taken short, or people would walk through it. */
export function wagonBody(load: number, d: Detail, yoked = false): Prop {
  const n = d ? 3 : 5, mid = BACK + LONG / 2, side = (s: number, y: number, h: number): Poly => xf(block(0.07, h, LONG), { p: [s * (0.83 + (y - DECK) * 0.22), y, mid], r: [0, 0, s * -0.21] });
  const out: Prop = [part(join(xf(block(1.62, 0.12, LONG), { p: [0, DECK - 0.06, mid] }), ...[-1, 1].flatMap((s) => [side(s, DECK + 0.19, 0.34), side(s, DECK + 0.56, 0.32)]), ...(d ? [] : [-1, 1].flatMap((s) => [BACK + 0.12, mid, BACK + LONG - 0.12].map((z) => xf(block(0.09, 0.86, 0.1), { p: [s * (0.87 + 0.36 * 0.22 + 0.05), DECK + 0.32, z], r: [0, 0, s * -0.21] })))),
    xf(block(1.7, 0.62, 0.07), { p: [0, DECK + 0.3, BACK] }), xf(block(1.7, 0.5, 0.07), { p: [0, DECK + 0.24, BACK + LONG] }), xf(block(1.3, 0.07, 0.42), { p: [0, DECK + 0.66, BACK + LONG - 0.35] })), OAK)];
  // Axles, the reach between them, and the pole with its yoke.
  out.push(part(join(...[-1.25, 1.2].map((z, i) => xf(block(2.0, 0.15, 0.16), { p: [0, i ? 0.6 : 0.7, z] })), xf(block(1.3, 0.18, 0.2), { p: [0, 0.82, 1.2] }), yoked ? tube([[0, 0.72, -1.2], [0, 0.66, 1.2], [0, 0.74, 2.2], [0, 0.98, 4.3]], [0.07, 0.07, 0.065, 0.05], d ? 4 : 6) : tube([[0, 0.72, -1.2], [0, 0.66, 1.2], [0, 0.4, 2.2], [0, 0.16, 3.0]], [0.07, 0.07, 0.065, 0.05], d ? 4 : 6), ...(yoked ? [tube([[-1.05, 1.24, 4.05], [-0.55, 1.36, 4.05], [0, 1.18, 4.05], [0.55, 1.36, 4.05], [1.05, 1.24, 4.05]], [0.05, 0.07, 0.075, 0.07, 0.05], d ? 4 : 6)] : [])), { ...OAK, c: '#5f4a34' }));
  if (load > 0) {
    const crate = (x: number, z: number, s: number, a: number, y = DECK): Poly => xf(block(s, s * 0.8, s, { y0: 0, bev: d ? 0 : 0.03 }), { p: [x, y, z], r: [0, a, 0] }), sack = (x: number, y: number, z: number, a: number): Poly => xf(loft([{ y: -0.4, rx: 0.1, rz: 0.08 }, { y: -0.26, rx: 0.25, rz: 0.2 }, { y: 0.18, rx: 0.26, rz: 0.21 }, { y: 0.4, rx: 0.12, rz: 0.1 }], { n: d ? 5 : 9 }), { p: [x, y, z], r: [Math.PI / 2 - 0.1, a, 0] });
    const cask = (x: number, z: number): Poly => xf(loft([{ y: 0, r: 0.27 }, { y: 0.42, r: 0.34 }, { y: 0.84, r: 0.27 }], { n: d ? 7 : 12 }), { p: [x, DECK, z] });
    out.push(part(join(crate(-0.38, -1.5, 0.74, 0.08), crate(0.42, -1.45, 0.66, -0.1), ...(load > 1 ? [crate(-0.4, -0.65, 0.7, -0.05), crate(0.36, -0.7, 0.72, 0.12), crate(-0.05, -1.1, 0.6, 0.3, DECK + 0.6)] : [])), OAK), part(join(sack(0.38, DECK + 0.2, 0.2, 0.2), sack(-0.34, DECK + 0.2, 0.05, 1.4), ...(load > 1 ? [sack(0.02, DECK + 0.55, 0.15, 0.7), sack(-0.4, DECK + 0.2, 1.1, 0.1), sack(0.4, DECK + 0.2, 1.15, 1.2)] : [])), SACK), part(cask(-0.38, 0.82), OAK));
    if (!d) out.push(part(join(...[-0.38].map((x) => join(...[0.16, 0.68].map((y) => xf(loft([{ y: -0.03, r: 0.318 }, { y: 0.03, r: 0.318 }], { n: 12 }), { p: [x, DECK + y, 0.82] }))))), IRON));
  }
  if (load > 1) {
    // Hoops of ash, and a sheet that has been wet more often than dry: it sags between them and gapes at both ends.
    const hoop = (z: number, k: number): V3[] => Array.from({ length: n * 2 + 1 }, (_, i): V3 => { const a = -1.72 + (3.44 * i) / (n * 2); return [Math.sin(a) * 1.02 * k, DECK + 0.62 + Math.cos(a) * 1.12 * k, z]; }), zs = d ? [BACK - 0.1, mid, BACK + LONG + 0.1] : [BACK - 0.25, BACK + 0.15, BACK + 0.7, BACK + 1.25, BACK + 1.9, BACK + 2.55, BACK + 3.15, BACK + LONG - 0.1, BACK + LONG + 0.3];
    out.push(part(sheet(zs.map((z, j) => hoop(z, d ? 1 : j === 0 ? 1.07 : j === zs.length - 1 ? 1.12 : j % 2 ? 1 : 0.95))), TILT)); out.push(part(xf(loft([{ y: -0.02, r: 0.86 }, { y: 0.02, r: 0.86 }], { n: 14 }), { r: [Math.PI / 2, 0, 0], p: [0, DECK + 0.62, BACK + 0.35] }), { c: '#2c241b', v: 0, top: 0, surf: 'none' }), part(xf(loft([{ y: -0.02, r: 0.86 }, { y: 0.02, r: 0.86 }], { n: 14 }), { r: [Math.PI / 2, 0, 0], p: [0, DECK + 0.62, BACK + LONG - 0.55] }), { c: '#2c241b', v: 0, top: 0, surf: 'none' }));
    if (!d) out.push(part(join(...[-1, 1].flatMap((s) => [-1.5, -0.3, 0.9].map((z) => tube([[s * 1.02, DECK + 0.46, z], [s * 0.99, DECK + 0.1, z + 0.12]], [0.018], 3)))), ROPE), part(join(xf(loft([{ y: -0.28, r: 0.15 }, { y: 0, r: 0.19 }, { y: 0.28, r: 0.15 }], { n: 9 }), { p: [1.12, DECK + 0.05, -0.1] })), OAK));
  }
  return out;
}
/** As the kit's carver knows wheels: a round board with a hub. Its middle at `p`. */
const plainWheel = (p: V3, r: number, d: Detail): Poly => xf(join(loft([{ y: -0.06, r }, { y: 0.06, r }], { n: d ? 7 : 14, capBot: true }), ...(d ? [] : [loft([{ y: -0.14, r: 0.14 }, { y: 0.14, r: 0.14 }], { n: 7 })])), { r: [0, 0, Math.PI / 2], p });
export const standingWagon = (load: number, d: Detail): Prop => [...wagonBody(load, d), part(join(...WHEELS.map((w) => plainWheel([w.x, w.r, w.z], w.r, d))), { ...OAK, c: (f) => (Math.abs(f.nx) > 0.8 ? '#5a4833' : '#3b3532') })];
/** Round its own middle, with spokes: this one turns. */
export function rollingWheel(r: number): Prop {
  const n = 16, rim = Array.from({ length: n + 1 }, (_, i): V3 => [0, Math.cos((i / n) * TAU) * (r - 0.055), Math.sin((i / n) * TAU) * (r - 0.055)]), spokes = Array.from({ length: 8 }, (_, i) => tube([[0, 0, 0], [0, Math.cos(i * 0.7854) * (r - 0.08), Math.sin(i * 0.7854) * (r - 0.08)]], [0.042, 0.032], 5));
  return [part(join(tube(rim, [0.06], 6), ...spokes, xf(loft([{ y: -0.15, r: 0.1 }, { y: 0, r: 0.14 }, { y: 0.15, r: 0.1 }], { n: 9 }), { r: [0, 0, Math.PI / 2] })), OAK)];
}
