import { mulberry32 } from '@frontier/shared';
import { block, join, loft, rock, tube, warp, xf, type Paint, type Poly, type V3 } from '../../materials/geo/index.ts';
import { flame } from '../dungeon/pieces/common.ts';
import { part, type Prop } from '../kit/prop.ts';

/** What people have left in the ground. Sober things, made of few pieces: base at y = 0, front towards +z. */
const TAU = Math.PI * 2;
const ash: Paint = { c: '#7d6b52', v: 0.09, top: 0.12, surf: 'timber' }, old: Paint = { c: '#4b3d30', v: 0.09, top: 0.1, surf: 'timber' }, iron: Paint = { c: '#4d4a47', v: 0.07, top: 0.2, surf: 'metal' }, antler: Paint = { c: '#a8997a', v: 0.1, top: 0.16, surf: 'bone' };
const chalk: Paint = { c: (f) => (f.g % 4 === 1 ? '#a39c8b' : '#c2bcab'), v: 0.08, top: 0.1, surf: 'stone' }, flint: Paint = { c: (f) => (f.g % 5 === 0 ? '#b9b3a4' : f.g % 3 === 0 ? '#1f2023' : '#2c2d31'), v: 0.06, top: 0.22, surf: 'metal' };
const straw: Paint = { c: '#9c8a5a', v: 0.12, top: 0.1, surf: 'cloth' }, bark: Paint = { c: '#54452f', v: 0.1, top: 0.08, surf: 'bark' }, wax: Paint = { c: '#a89a78', v: 0.06, glow: 0.1, surf: 'none' };
const q = (n: number) => mulberry32(n * 7919 + 31);

/** A rush dipped in fat, in an iron nip on a stake. It burns for a quarter of an hour; somebody goes round. */
export function rush(v: number): Prop {
  const r = q(v + 1), lean = (r() - 0.5) * 0.24, top: V3 = [lean, 1.22, 0.06], tip: V3 = [lean + 0.16, 1.44, 0.1];
  return [part(tube([[0, -0.1, 0], [lean * 0.4, 0.6, 0.03], top], [0.035, 0.03, 0.026], 5), old), part(join(tube([top, [top[0], 1.3, 0.07]], [0.02, 0.016], 5), xf(block(0.05, 0.09, 0.02), { p: [top[0] + 0.02, 1.32, 0.07], r: [0, 0, -0.5] })), iron), part(tube([[top[0] - 0.2, 1.16, 0.05], [top[0], 1.31, 0.07], tip], [0.009, 0.011, 0.01], 4), wax), flame([tip[0], tip[1] - 0.02, tip[2]], 1.25)];
}
/** The same stuck into the wall: `lift` is where it hangs. */
export function rushWall(v: number): Prop {
  const r = q(v + 40), a = 0.14 + r() * 0.1;
  return [part(join(tube([[0, 0, -0.35], [0, 0.03, 0.02], [0, 0.1, 0.16]], [0.03, 0.024, 0.018], 5)), iron), part(tube([[-0.12, 0.0, 0.14], [0, 0.11, 0.17], [a, 0.24, 0.2]], [0.009, 0.011, 0.01], 4), wax), flame([a, 0.22, 0.2], 1.25)];
}
const snath = (y: number): Poly => join(tube([[0, y - 1.5, 0], [0.05, y - 0.9, 0.05], [-0.03, y - 0.3, 0.0], [0.0, y + 0.1, 0.03]], [0.026, 0.028, 0.026, 0.024], 6), tube([[0.03, y - 0.75, 0.04], [0.05, y - 0.72, 0.2]], [0.014, 0.014], 4), tube([[0, y - 0.35, 0.02], [0.02, y - 0.32, 0.17]], [0.014, 0.014], 4));
const edge = (y: number, long: number, wide: number, back: number): Poly => warp(block(long, wide, 0.02, { n: 6 }), (x, yy, z) => { const t = (x + long / 2) / long; return [x + long / 2, y + yy * (1 - t * 0.85) - t * t * back, z + 0.03]; });
/** One on its peg, blade up. They hang along the wall in the order in which they were given up: 0 to 2 iron, then bronze, and the last two are a stick with flints set in it. */
export function scythe(i: number): Prop {
  const H = 2.15 - i * 0.09, long = 1.02 - i * 0.09, r = q(i + 420), wood = join(xf(snath(H), { p: [0, 0, 0.1], r: [0.05, 0, (r() - 0.5) * 0.1] }), tube([[0.06, H - 0.42, -0.25], [0.06, H - 0.4, 0.22]], [0.028, 0.02], 5));
  const blade = (paint: Paint): Prop[number] => part(xf(edge(H + 0.06, long, 0.1, 0.24), { p: [-0.02, 0, 0.12] }), paint);
  if (i < 5) return [part(wood, old), blade(i < 3 ? { c: ['#8f8c85', '#77726a', '#6a5546'][i]!, v: 0.08, top: 0.3, surf: 'metal' } : { c: i === 3 ? '#8a7442' : '#5f7a62', v: 0.1, top: 0.25, surf: 'metal' })];
  const teeth = join(...Array.from({ length: 6 }, (_, k) => xf(rock(r, 0.075, { detail: 1, cuts: 8, squash: [1.25, 0.8, 0.35] }), { p: [0.1 + k * 0.105, H + 0.06 - (k * k) * 0.008, 0.13] })));
  return [part(join(wood, tube([[0, H + 0.12, 0.12], [0.35, H + 0.1, 0.12], [0.72, H - 0.08, 0.12]], [0.032, 0.03, 0.018], 6)), old), part(teeth, flint)];
}
/** Woven hazel, a length of it. */
export function hurdle(v: number): Prop {
  const r = q(v + 80), posts = Array.from({ length: 6 }, (_, i) => tube([[-0.95 + i * 0.38, -0.1, 0], [-0.95 + i * 0.38 + (r() - 0.5) * 0.05, 1.08 + r() * 0.1, 0]], [0.026, 0.02], 5)), rods = Array.from({ length: 9 }, (_, k) => tube(Array.from({ length: 12 }, (_, i): V3 => [-1.02 + i * 0.186, 0.14 + k * 0.1 + (r() - 0.5) * 0.03, Math.sin(i * 1.55 + (k % 2) * Math.PI) * 0.035]), Array.from({ length: 12 }, () => 0.014 + r() * 0.006), 4));
  return [part(join(...posts), old), part(join(...rods), ash)];
}
export function trough(): Prop { return [part(join(xf(block(1.7, 0.12, 0.5), { p: [0, 0.26, 0] }), ...[-1, 1].map((s) => xf(block(1.7, 0.34, 0.07), { p: [0, 0.42, s * 0.24], r: [s * 0.24, 0, 0] })), ...[-1, 1].map((s) => xf(block(0.07, 0.36, 0.52), { p: [s * 0.84, 0.4, 0] })), ...[-1, 1].map((s) => xf(block(0.12, 0.3, 0.56), { p: [s * 0.55, 0.12, 0] }))), old), part(xf(block(1.55, 0.03, 0.4), { p: [0, 0.47, 0] }), straw)]; }
export function litter(v: number): Prop { const r = q(v + 120); return [part(join(...Array.from({ length: 46 }, () => { const a = r() * TAU, d = Math.sqrt(r()) * 1.35; return xf(block(0.34 + r() * 0.3, 0.012, 0.016), { p: [Math.sin(a) * d, 0.015 + r() * 0.03, Math.cos(a) * d], r: [(r() - 0.5) * 0.2, r() * TAU, 0] }); })), straw)]; }
/** Splinters and spoilt lumps, where somebody has sat for thirty years. */
export function flintHeap(v: number): Prop {
  const r = q(v + 160), big = Array.from({ length: 13 }, () => { const a = r() * TAU, d = Math.sqrt(r()) * 0.6; return xf(rock(r, 0.13 + r() * 0.12, { detail: 1, cuts: 7, rough: 0.05 }), { p: [Math.sin(a) * d, (0.62 - d) * 0.55 * r() + 0.06, Math.cos(a) * d] }); }), small = Array.from({ length: 34 }, () => { const a = r() * TAU, d = 0.5 + r() * 0.8; return xf(rock(r, 0.03 + r() * 0.05, { detail: 0, cuts: 3, squash: [1.6, 0.4, 1] }), { p: [Math.sin(a) * d, 0.012, Math.cos(a) * d], r: [0, r() * 6, 0] }); });
  return [part(xf(rock(r, 0.6, { detail: 2, cuts: 0, rough: 0.12, squash: [1.05, 0.5, 1.05] }), { p: [0, 0, 0] }), chalk), part(join(...big, ...small), flint)];
}
export function rubble(v: number): Prop { const r = q(v + 200); return [part(join(...Array.from({ length: 12 }, () => { const a = r() * TAU, d = Math.sqrt(r()) * 1.0; return xf(rock(r, 0.12 + r() * 0.26, { detail: 1, cuts: 8, rough: 0.05 }), { p: [Math.sin(a) * d, 0.04 + r() * 0.06, Math.cos(a) * d], r: [r(), r() * 6, r()] }); })), chalk)]; }
/** A red deer's antler with all tines off but one: that is a pick, and has been one for longer than there has been iron. */
export function picks(v: number): Prop {
  const r = q(v + 240); return [part(join(...Array.from({ length: 1 + (v % 3) }, (_, i) => xf(join(tube([[-0.42, 0, 0], [-0.1, 0.05, 0.02], [0.28, 0.03, 0.02], [0.4, 0.02, 0]], [0.028, 0.032, 0.036, 0.045], 6), tube([[0.27, 0.03, 0.02], [0.33, 0.05, 0.14], [0.3, 0.05, 0.27]], [0.028, 0.02, 0.004], 5)), { p: [(r() - 0.5) * 0.5, 0.03 + i * 0.05, (r() - 0.5) * 0.4], r: [0, r() * TAU, 0] }))), antler)];
}
/** What the turf over the mouth has let down. Hangs from y = 0. */
export function roots(v: number): Prop {
  const r = q(v + 280); return [part(join(...Array.from({ length: 16 }, () => { const x = (r() - 0.5) * 2.6, z = (r() - 0.5) * 0.5, l = 0.1 + r() * r() * 0.6, b = (r() - 0.5) * 0.36; return tube([[x, 0.12, z], [x + b * 0.4, -l * 0.4, z + b * 0.3], [x + b, -l * 0.75, z], [x + b * 0.7, -l, z + b * 0.4]], [0.024, 0.017, 0.01, 0.002], 4); })), bark)];
}
/** Three timbers where the hill leans on somebody's work: two posts and a cap, wedged. `half`: half the width inside, `h`: height. */
export function frame(half: number, h: number, v: number): Prop {
  const r = q(v + 320), s = (r() - 0.5) * 0.12; return [part(join(...[-1, 1].map((k) => tube([[k * (half + 0.12), -0.3, 0], [k * (half + 0.05 + s * k), h * 0.55, 0.03], [k * (half - 0.02), h + 0.05, 0]], [0.17, 0.155, 0.15], 7)), xf(loft([{ y: -half - 0.55, r: 0.18 }, { y: half + 0.55, r: 0.165 }], { n: 7 }), { r: [0, 0, Math.PI / 2 + s * 0.4], p: [0, h + 0.16, 0] }), ...[-1, 1].map((k) => xf(block(0.26, 0.06, 0.2), { p: [k * (half - 0.02), h + 0.02, 0.02], r: [0, 0, k * 0.12] }))), { c: '#5b4a39', v: 0.1, top: 0.1, surf: 'bark' })];
}
/** A stool and a block, and a leather to hold the stone in. */
export function bench(): Prop { return [part(join(xf(loft([{ y: 0, r: 0.21 }, { y: 0.4, r: 0.19 }], { n: 9 }), { p: [0, 0, -0.35] }), xf(loft([{ y: 0, r: 0.17 }, { y: 0.52, r: 0.2 }], { n: 9 }), { p: [0.1, 0, 0.42] })), old), part(xf(block(0.4, 0.02, 0.36), { p: [0.1, 0.53, 0.42], r: [0, 0.4, 0] }), { c: '#6d543c', v: 0.1, surf: 'cloth' }), part(xf(rock(q(9), 0.12, { detail: 1, cuts: 8 }), { p: [0.1, 0.62, 0.42] }), flint)]; }
/** Lumps of chalk with a hollow in them, a little fat and a wick: the oldest lamps there are. */
export function cups(v: number): Prop {
  const r = q(v + 360), at = Array.from({ length: 3 + (v % 2) }, (_, i): V3 => { const a = (i * TAU) / 3.4 + r(), d = 0.12 + r() * 0.24; return [Math.sin(a) * d, 0, Math.cos(a) * d]; });
  return [part(join(...at.map((p) => xf(loft([{ y: -0.05, r: 0.085 }, { y: 0.05, r: 0.1 }, { y: 0.1, r: 0.085 }, { y: 0.085, r: 0.05 }], { n: 8 }), { p, r: [0, r() * 3, 0], s: 0.8 + r() * 0.5 }))), chalk), ...at.map((p) => flame([p[0], 0.085, p[2]], 0.75))];
}
