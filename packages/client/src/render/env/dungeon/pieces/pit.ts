import { block, join, loft, rock, tube, warp, xf, type Paint, type Poly, type V3 } from '../../../materials/geo/index.ts';
import { part, type Prop } from '../../kit/prop.ts';
import { TAU, dice, flame, ivory, oak, oakDark, rust, type Piece, type Where } from './common.ts';

/**
 * Number Nine. What the Skarn have put there is thick, square and in its place: timber, rails, hooks with numbers. Above that it
 * is chalk, and above that nobody has put anything there but birds: twigs, moss, helmets.
 */
const prop: Paint = { c: (f) => (f.g % 5 === 0 ? '#7a5c3c' : f.g % 3 ? '#8a6a45' : '#6f5336'), v: 0.09, top: 0.12, surf: 'timber' };
const old: Paint = { c: (f) => (f.g % 4 === 0 ? '#6f6450' : f.g % 3 ? '#85785f' : '#7a6e58'), v: 0.09, top: 0.12, surf: 'timber' };
const iron: Paint = { c: (f) => (f.g % 6 === 0 ? '#5b4335' : '#4b4a4b'), v: 0.08, top: 0.22, surf: 'metal' };
const bright: Paint = { c: '#83868a', v: 0.05, top: 0.3, surf: 'metal' };
const brass: Paint = { c: '#a98343', v: 0.06, top: 0.28, surf: 'metal' };
const slate: Paint = { c: (f) => (f.g % 4 === 0 ? '#59636e' : f.g % 3 ? '#434c57' : '#4d5661'), v: 0.12, top: 0.16, surf: 'stone' };
const chalk: Paint = { c: (f) => (f.g % 4 === 0 ? '#d2cdbd' : '#bab5a6'), v: 0.08, top: 0.14, surf: 'stone' };
const snow: Paint = { c: (f) => (f.ny > 0.4 ? '#f0f4f7' : '#cbd6df'), v: 0.03, top: 0.06, surf: 'none' };
const moss: Paint = { c: (f) => (f.g % 3 ? '#5f6f3c' : '#71814a'), v: 0.12, top: 0.14, surf: 'cloth' };
const twig: Paint = { c: (f) => (f.g % 3 ? '#6b5a42' : '#7f6d51'), v: 0.12, top: 0.12, surf: 'bark' };
const sack: Paint = { c: (f) => (f.g % 5 === 0 ? '#5a5444' : '#6b6450'), v: 0.07, top: 0.1, surf: 'cloth' };
const DARK: Paint = { c: '#0c0d10', v: 0, top: 0, surf: 'none' };
const CHALKED: Paint = { c: '#d9d6cb', v: 0.05, top: 0, surf: 'none' };
/** A trunk, a little crooked, from `y0` up. */
const trunk = (h: number, r: number, bend = 0.04, n = 9): Poly => warp(loft([{ y: 0, r: r * 1.06 }, { y: h * 0.5, r }, { y: h, r: r * 0.94 }], { n }), (x, y, z) => [x + bend * Math.sin((y / h) * Math.PI), y, z]);

/** Two legs, a cap, a wedge on each side: 6.6 m from wall to wall, and the roof stays up. The older ones (1) have been there longer than their names. */
function pitSet(v: number, at: Where): Prop {
  const q = dice(v + 700), h = Math.min(4.3, Math.max(2.8, at.tall + 1.2)), wood = v ? old : prop, r = v ? 0.15 : 0.19;
  return [
    part(join(...[-1, 1].flatMap((s) => [xf(trunk(h, r, 0.05 * s * q()), { p: [s * 2.96, 0, 0], r: [0, 0, s * 0.045] }), xf(trunk(1.25, r * 0.6, 0), { p: [s * 2.86, h - 0.95, 0], r: [0, 0, s * 0.85] })]), xf(trunk(6.5, r * 1.12, 0.06), { r: [0, 0, Math.PI / 2], p: [3.25, h + 0.1, 0] })), wood),
    part(join(...[-1, 1].map((s) => xf(block(0.34, 0.09, 0.3, { tx: 0.7 }), { p: [s * 2.84, h - 0.04, 0] })), ...(v ? [] : [-1.6, 0, 1.6].map((x) => xf(block(0.16, 0.05, 1.5), { p: [x, h + 0.3, 0], r: [0, q() * 0.3, 0] })))), v ? prop : old),
  ];
}
/** What holds up a room. Straight (0), one that has taken more than its share (1), or a very old one (2). A chalk mark at knocking height. */
function pitProp(v: number, at: Where): Prop {
  const h = Math.max(3, at.tall), wood = v === 2 ? old : prop, q = dice(v + 710);
  return [
    part(join(trunk(h - 0.3, 0.3, v === 1 ? 0.14 : 0.03, 11), xf(block(1.5, 0.26, 0.66, { bev: 0.03 }), { p: [0, h - 0.17, 0] }), xf(block(0.9, 0.12, 0.9, { y0: 0, bev: 0.02 }), {})), { ...wood, fade: [0, 2, 0.75] }),
    part(join(...[-1, 1].map((s) => xf(block(0.5, 0.12, 0.34, { tx: 0.4 }), { p: [s * 0.24, 0.18, 0.12], r: [0, 0, s * 0.1] })), ...(v === 1 ? Array.from({ length: 5 }, (_, i) => { const a = i * 1.3 + q(); return xf(block(0.05, 1.1 + q(), 0.05, { tx: 0.2 }), { p: [Math.sin(a) * 0.32, 1.4 + i * 0.35, Math.cos(a) * 0.32], r: [Math.cos(a) * 0.12, 0, -Math.sin(a) * 0.12] }); }) : [])), old),
    part(join(...(v === 1 ? [0.55, 0.72] : [0.8]).map((k) => loft([{ y: h * k * 0.4, r: 0.335 }, { y: h * k * 0.4 + 0.09, r: 0.335 }], { n: 11, capTop: false, capBot: false }))), v === 1 ? iron : CHALKED),
  ];
}
/** Four metres of road for tubs. */
const rails = (): Prop => [part(join(...[-1.6, -0.8, 0, 0.8, 1.6].map((z, i) => xf(block(1.56, 0.09, 0.2, { y0: 0, bev: 0.015 }), { p: [0, 0.005, z], r: [0, 0.03 * (i % 3 - 1), 0] }))), old), part(join(...[-0.5, 0.5].flatMap((x) => [xf(block(0.05, 0.11, 4.02, { y0: 0 }), { p: [x, 0.09, 0] }), xf(block(0.11, 0.03, 4.02, { y0: 0 }), { p: [x, 0.09, 0] })])), bright)];
/** On four wheels: heaped with what nobody has tipped (0), or empty, with a coat in it (1). */
export function mineTub(v: number): Prop {
  const q = dice(v + 720), wheel = (x: number, z: number): Poly => xf(loft([{ y: -0.05, r: 0.17 }, { y: 0, r: 0.2 }, { y: 0.05, r: 0.17 }], { n: 11 }), { r: [0, 0, Math.PI / 2], p: [x, 0.2, z] });
  return [
    part(join(...[-1, 1].flatMap((s) => [xf(block(0.06, 0.78, 1.8, { y0: 0 }), { p: [s * 0.58, 0.42, 0], r: [0, 0, s * -0.12] }), xf(block(1.2, 0.78, 0.06, { y0: 0 }), { p: [0, 0.42, s * 0.9], r: [s * 0.08, 0, 0] })]), xf(block(1.1, 0.08, 1.8), { p: [0, 0.42, 0] })), prop),
    part(join(...[-0.62, 0.62].map((z) => xf(block(1.34, 0.07, 0.08), { p: [0, 1.14, z * 1.44] })), ...[-1, 1].map((s) => xf(block(0.08, 0.07, 1.9), { p: [s * 0.66, 1.16, 0] })), ...[-0.55, 0.55].flatMap((z) => [wheel(-0.5, z), wheel(0.5, z)]), xf(block(0.1, 0.1, 0.3), { p: [0, 0.44, 1.06] })), iron),
    ...(v ? [part(warp(block(0.7, 0.1, 0.9, { bev: 0.04, n: 3 }), (x, y, z) => [x, y + 0.5 + 0.06 * Math.sin(x * 9) * Math.cos(z * 7), z]), sack)] : [part(join(...Array.from({ length: 9 }, (_, i) => xf(rock(q, 0.24 + q() * 0.16, { detail: 1, cuts: 5, rough: 0.05 }), { p: [(q() - 0.5) * 0.8, 1.14 + (i > 5 ? 0.2 : 0) + q() * 0.08, (q() - 0.5) * 1.3] }))), slate)]),
  ];
}
/** DOWN and UP, twenty hooks each. On this one there is one more on the left than on the right; the empty one (1) is for the other shift. */
function tallies(v: number): Prop {
  const hooks = [-1, 1].flatMap((s) => Array.from({ length: 20 }, (_, i) => [s * 0.72 + ((i % 5) - 2) * 0.22, 0.42 - Math.floor(i / 5) * 0.27, s, i] as const)), hung = hooks.filter(([, , s, i]) => (v ? (i * 7) % 11 === 0 : s < 0 || i !== 13));
  return [
    part(join(xf(block(2.9, 1.4, 0.06, { bev: 0.015 }), { p: [0, 0, 0.03] }), xf(block(3.04, 0.1, 0.1), { p: [0, 0.72, 0.05] }), xf(block(3.04, 0.1, 0.1), { p: [0, -0.72, 0.05] }), xf(block(0.06, 1.36, 0.08), { p: [0, 0, 0.05] })), oakDark),
    part(join(...hooks.map(([x, y]) => tube([[x, y, 0.06], [x, y - 0.01, 0.12], [x, y + 0.04, 0.13]], [0.012, 0.012, 0.008], 4))), iron),
    part(join(...hung.map(([x, y, , i]) => xf(loft([{ y: -0.008, r: 0.06 }, { y: 0.008, r: 0.06 }], { n: 9 }), { r: [Math.PI / 2 + 0.1, 0, 0.1 * Math.sin(i * 5)], p: [x, y - 0.05, 0.125] }))), brass),
    // Four strokes and one across, as often as there is room for them.
    part(join(...[-1, 1].map((s) => xf(block(s < 0 ? 0.5 : 0.28, 0.035, 0.008), { p: [s * 0.72, 0.6, 0.066] })), ...Array.from({ length: 18 }, (_, i) => xf(block(0.012, 0.09, 0.006), { p: [-1.25 + (i % 9) * 0.05 + Math.floor((i % 9) / 5) * 0.03, -0.55 - Math.floor(i / 9) * 0.0, 0.066], r: [0, 0, i % 5 === 4 ? 1 : 0.06] }))), CHALKED),
  ];
}
/** Lamps for a shift, trimmed and filled. Four of them burn. */
function lampShelf(v: number): Prop {
  const at = Array.from({ length: 12 }, (_, i) => [-1.15 + (i % 6) * 0.46, 0.78 + Math.floor(i / 6) * 0.62, i] as const), lit = at.filter(([, , i]) => (i * 5 + v) % 3 === 0);
  return [
    part(join(...[-1.42, 1.42].map((x) => xf(block(0.08, 2, 0.5, { y0: 0 }), { p: [x, 0, 0] })), ...[0.1, 0.72, 1.34, 1.94].map((y) => xf(block(2.92, 0.05, 0.54), { p: [0, y, 0] })), xf(block(2.9, 1.9, 0.04, { y0: 0 }), { p: [0, 0.04, -0.24] })), prop),
    part(join(...at.map(([x, y]) => xf(join(loft([{ y: 0, r: 0.1 }, { y: 0.05, r: 0.1 }], { n: 8 }), loft([{ y: 0.24, r: 0.1 }, { y: 0.31, r: 0.04 }], { n: 8 }), tube([[-0.07, 0.3, 0], [0, 0.42, 0], [0.07, 0.3, 0]], [0.01, 0.01, 0.01], 4)), { p: [x, y - 0.03, 0.04] }))), brass),
    part(join(...at.filter((a) => !lit.includes(a)).map(([x, y]) => xf(loft([{ y: 0.05, r: 0.075 }, { y: 0.24, r: 0.075 }], { n: 8, capTop: false, capBot: false }), { p: [x, y - 0.03, 0.04] }))), { c: '#39403f', v: 0.06, top: 0.2, surf: 'none' }),
    part(join(...lit.map(([x, y]) => xf(loft([{ y: 0.05, r: 0.08 }, { y: 0.24, r: 0.08 }], { n: 8 }), { p: [x, y - 0.03, 0.04] }))), { c: '#ffc970', glow: 0.95, v: 0.03, top: 0, surf: 'none' }),
  ];
}
/** On a bracket, at the height of somebody's hand, with its glass clean. */
const pitLamp = (): Prop => [part(join(xf(block(0.12, 0.4, 0.06), { p: [0, 0.18, 0.03] }), tube([[0, 0.3, 0.04], [0, 0.42, 0.2], [0, 0.34, 0.34]], [0.022, 0.02, 0.016], 5), xf(join(loft([{ y: -0.2, r: 0.1 }, { y: -0.14, r: 0.11 }], { n: 9 }), loft([{ y: 0.1, r: 0.12 }, { y: 0.2, r: 0.05 }, { y: 0.24, r: 0.02 }], { n: 9 }), ...[0, 1, 2, 3].map((i) => { const a = (i / 4) * TAU + 0.4; return tube([[Math.sin(a) * 0.1, -0.14, Math.cos(a) * 0.1], [Math.sin(a) * 0.11, 0.1, Math.cos(a) * 0.11]], [0.009, 0.009], 4); })), { p: [0, 0.08, 0.34] })), iron), part(xf(loft([{ y: -0.13, r: 0.07 }, { y: -0.02, r: 0.095 }, { y: 0.1, r: 0.07 }], { n: 9, capTop: false, capBot: false }), { p: [0, 0.08, 0.34] }), { c: '#ffd48c', glow: 0.8, v: 0.03, top: 0, surf: 'none' }), flame([0, -0.03, 0.34], 0.9)];
/** A drum with the rope on it, two cogs, a brake, and a dial with one hand. */
function winch(): Prop {
  const cog = (r: number, n: number, p: V3): Poly => xf(join(loft([{ y: -0.05, r }, { y: 0.05, r }], { n: 18 }), ...Array.from({ length: n }, (_, i) => { const a = (i / n) * TAU; return xf(block(0.1, 0.1, 0.14), { p: [Math.sin(a) * (r + 0.04), 0, Math.cos(a) * (r + 0.04)], r: [0, a, 0] }); })), { r: [0, 0, Math.PI / 2], p });
  return [
    part(join(xf(block(2.9, 0.2, 1.9, { y0: 0, bev: 0.03 }), {}), ...[-1.05, 1.05].flatMap((x) => [-1, 1].map((s) => xf(block(0.2, 1.75, 0.2, { y0: 0 }), { p: [x, 0.15, s * 0.62], r: [s * -0.3, 0, 0] }))), ...[-1.05, 1.05].map((x) => xf(block(0.26, 0.24, 0.5), { p: [x, 1.72, 0] }))), prop),
    part(join(xf(loft([{ y: -0.86, r: 0.72 }, { y: -0.8, r: 0.72 }, { y: -0.79, r: 0.5 }, { y: 0.79, r: 0.5 }, { y: 0.8, r: 0.72 }, { y: 0.86, r: 0.72 }], { n: 20 }), { r: [0, 0, Math.PI / 2], p: [0, 1.5, 0] }), cog(0.52, 16, [1.32, 1.5, 0]), cog(0.24, 8, [1.32, 0.82, 0.34]), xf(block(0.08, 1.5, 0.1), { p: [-1.34, 1.2, 0.5], r: [0.4, 0, 0] }), xf(block(0.12, 0.12, 0.34), { p: [-1.34, 1.9, 0.82] })), iron),
    part(join(...Array.from({ length: 9 }, (_, i) => xf(loft([{ y: -0.07, r: 0.54 }, { y: 0, r: 0.58 }, { y: 0.07, r: 0.54 }], { n: 16, capTop: false, capBot: false }), { r: [0, 0, Math.PI / 2], p: [-0.62 + i * 0.155, 1.5, 0] }))), { c: '#a08a5e', v: 0.12, top: 0.1, surf: 'cloth' }),
  ];
}
/** The wheel over the shaft, two metres and a half of it, and the rope that runs down from it. */
const sheave = (): Prop => { const n = 22, ring = (r: number): V3[] => Array.from({ length: n + 1 }, (_, i): V3 => [0, Math.sin((i / n) * TAU) * r, Math.cos((i / n) * TAU) * r]); return [part(join(tube(ring(1.3), ring(1.3).map(() => 0.1), 6), tube(ring(1.14), ring(1.14).map(() => 0.05), 5), ...Array.from({ length: 4 }, (_, i) => xf(block(0.07, 2.4, 0.09), { r: [(i / 4) * Math.PI, 0, 0] })), xf(loft([{ y: -0.7, r: 0.12 }, { y: 0.7, r: 0.12 }], { n: 9 }), { r: [0, 0, Math.PI / 2] })), iron), part(join(...[-0.8, 0.8].map((x) => xf(block(0.3, 0.34, 8.6), { p: [x, -0.24, 0] }))), prop)]; };
/** Rock that somebody ought to have tipped: slate (0), or with a shovel left standing in it (1). */
function spoilHeap(v: number, at: Where): Prop {
  const q = dice(v + 740), pale = at.style.wall.c[0] > '#9', paint: Paint = pale ? chalk : slate;
  return [part(join(xf(rock(q, 1.2, { detail: 2, cuts: 12, rough: 0.12, squash: [1.25, 0.66, 1.1] }), { p: [0, 0.2, 0] }), ...Array.from({ length: 26 }, (_, i) => { const a = q() * TAU, d = 0.5 + q() * 1.15, k = 0.14 + q() * 0.3; return xf(rock(q, k, { detail: 1, cuts: 6, rough: 0.04 }), { p: [Math.sin(a) * d * 1.1, Math.max(0.04, 1.02 - d * 0.8) + (i % 3) * 0.03, Math.cos(a) * d], r: [q() * 3, q() * 3, 0] }); })), paint),
    ...(v ? [part(xf(trunk(1.3, 0.025, 0.02, 6), { p: [0.3, 0.9, 0.2], r: [0.28, 0, -0.2] }), oak), part(xf(block(0.16, 0.05, 0.05), { p: [0.6, 2.12, 0.58], r: [0.28, 0, -0.2] }), oak)] : [])];
}
/** The good ones, sorted by length (0), and the gap where eight of them have been (1). */
function propStack(v: number): Prop {
  const q = dice(v + 750), logs: [number, number][] = []; for (let r = 0; r < 4; r++) for (let i = 0; i < 4 - (r % 2); i++) if (!(v && (r > 1 || (r === 1 && i > 0)))) logs.push([-0.54 + i * 0.36 + (r % 2) * 0.18, 0.2 + r * 0.31]);
  return [part(join(...logs.map(([z, y]) => xf(trunk(3.5 + q() * 0.3, 0.17, 0.03 * q(), 9), { r: [0, 0, Math.PI / 2], p: [1.8 + q() * 0.1, y, z] }))), prop), part(join(...[-1.3, 1.3].flatMap((x) => [-1, 1].map((s) => xf(block(0.1, 1.5, 0.1, { y0: 0 }), { p: [x, 0, s * 0.74] })))), iron)];
}
/** Picks, shovels, a saw. Two pegs are empty, and there is a chalk outline round each (1). */
function toolRack(v: number): Prop {
  const xs = [-1.2, -0.72, -0.24, 0.24, 0.72, 1.2], there = xs.filter((_, i) => !(v ? i === 1 || i === 4 : i === 3)), shaft = (x: number): Poly => xf(trunk(1.1, 0.022, 0, 6), { p: [x, -0.62, 0.11] });
  const head = (x: number, i: number): Poly => (i % 2 ? xf(warp(block(0.24, 0.34, 0.03, { bev: 0.01 }), (a, b, c) => [a * (1 - 0.3 * (b < 0 ? 1 : 0)), b, c + a * a]), { p: [x, 0.62, 0.11] }) : tube([[x - 0.32, 0.36, 0.11], [x, 0.5, 0.11], [x + 0.32, 0.36, 0.11]], [0.008, 0.035, 0.008], 6));
  return [part(join(xf(block(2.9, 0.12, 0.08), { p: [0, 0.18, 0.04] }), xf(block(2.9, 0.12, 0.08), { p: [0, -0.4, 0.04] })), oakDark), part(join(...there.map(shaft)), oak), part(join(...there.map((x) => head(x, xs.indexOf(x)))), iron), part(join(...xs.filter((x) => !there.includes(x)).map((x) => xf(block(0.05, 1.05, 0.008), { p: [x, -0.05, 0.086] }))), CHALKED)];
}
/** A stove made out of a wheel box, a kettle, eleven mugs. Whose turn it is stands on the slate. */
const cribKettle = (): Prop => { const q = dice(760); return [part(join(loft([{ y: 0.3, r: 0.34 }, { y: 0.36, r: 0.42 }, { y: 0.86, r: 0.4 }, { y: 0.92, r: 0.44 }], { n: 12 }), ...[0, 1, 2].map((i) => { const a = (i / 3) * TAU; return xf(block(0.07, 0.36, 0.07, { y0: 0 }), { p: [Math.sin(a) * 0.3, 0, Math.cos(a) * 0.3] }); }), tube([[0, 0.8, -0.3], [0, 1.4, -0.5], [0, 3, -0.52]], [0.09, 0.09, 0.09], 8)), iron), part(join(xf(loft([{ y: 0, r: 0.17 }, { y: 0.1, r: 0.2 }, { y: 0.22, r: 0.12 }, { y: 0.27, r: 0.03 }], { n: 11 }), { p: [0.05, 0.93, 0.04] }), tube([[0.2, 1.02, 0.04], [0.34, 1.1, 0.04], [0.38, 1.18, 0.04]], [0.03, 0.022, 0.018], 5), tube([[-0.09, 1.16, 0.04], [0.05, 1.36, 0.04], [0.19, 1.16, 0.04]], [0.013, 0.013, 0.013], 5)), { c: '#3f5a66', v: 0.06, top: 0.24, surf: 'metal' }), part(xf(block(0.2, 0.12, 0.02), { p: [0, 0.6, 0.41] }), { c: '#ff8c3a', glow: 0.9, v: 0.1, top: 0, surf: 'none' }), part(join(...Array.from({ length: 6 }, (_, i) => xf(loft([{ y: 0, r: 0.05 }, { y: 0.1, r: 0.055 }], { n: 8, capTop: false }), { p: [0.6 + (i % 3) * 0.16, 0.02, -0.2 + Math.floor(i / 3) * 0.2 + q() * 0.05] }))), ivory)]; };
/** The pump's own pipe, four metres of it. It knocks: three, and three. */
const pitPipe = (): Prop => [part(join(tube([[-2.02, 0, 0.2], [2.02, 0, 0.2]], [0.13, 0.13], 9), ...[-1.9, 0, 1.9].map((x) => xf(loft([{ y: -0.05, r: 0.19 }, { y: 0.05, r: 0.19 }], { n: 10 }), { r: [0, 0, Math.PI / 2], p: [x, 0, 0.2] })), ...[-1, 1].map((x) => xf(block(0.08, 0.5, 0.36), { p: [x, 0.02, 0.14] }))), rust)];

/** Of brass and willow, as large as a room; whoever built it over the small one thought that it would do. One side has been leant on from within. */
function greatCage(): Prop {
  const bars = 18, R = 2.1, H = 3.4, at = (i: number, y: number): V3 => { const a = (i / bars) * TAU, out = i > 1 && i < 6 ? 0.9 * Math.sin((y / H) * Math.PI) * Math.sin(((i - 1) / 5) * Math.PI) : 0, r = (R + out) * (y > H * 0.72 ? Math.sqrt(Math.max(0, 1 - ((y - H * 0.72) / (H * 0.3)) ** 2)) : 1); return [Math.sin(a) * r, y, Math.cos(a) * r]; };
  const hoop = (y: number, t: number): Poly => tube(Array.from({ length: bars * 2 + 1 }, (_, i) => at((i / 2) % bars, y)), Array.from({ length: bars * 2 + 1 }, () => t), 5);
  return [part(join(...Array.from({ length: bars }, (_, i) => i).filter((i) => i !== 3 && i !== 4).map((i) => { const pts = Array.from({ length: 8 }, (_, k) => at(i, (k / 7) * H)); return tube(pts, pts.map(() => 0.028), 5); }), hoop(0, 0.06), hoop(H * 0.36, 0.035), hoop(H * 0.7, 0.045), tube([[0, H, 0], [0, H + 0.3, 0], [0, H + 9, 0]], [0.09, 0.05, 0.04], 6)), brass), part(join(loft([{ y: -0.08, r: 2.1 }, { y: 0, r: 2.14 }], { n: 20 })), old), part(join(xf(loft([{ y: 0, r: 0.3 }, { y: 0.16, r: 0.36 }], { n: 11, capTop: false }), { p: [1.1, 0.02, 0.6] }), tube([[-1.6, 1.5, 0.3], [1.5, 1.6, -0.3]], [0.07, 0.07], 7)), prop)];
}
/** An old beam with its foot against the wall. Something very heavy has sat on it for four years. */
const roost = (): Prop => { const q = dice(780); return [part(join(tube([[-3.4, 5.2, -1.6], [-1, 4.9, -0.4], [1, 4.86, 0.4], [3.4, 5.1, 1.6]], [0.24, 0.26, 0.26, 0.22], 8), ...[-1, 1].map((s) => tube([[s * 2.6, 0, s * 1.2 - 0.9], [s * 2.7, 2.6, s * 1.25 - 0.5], [s * 2.6, 5, s * 1.2]], [0.2, 0.17, 0.15], 7))), old), part(join(...Array.from({ length: 13 }, () => { const x = (q() - 0.5) * 4.4; return xf(loft([{ y: 0, r: 0.14 + q() * 0.2 }, { y: 0.012, r: 0.1 }], { n: 7 }), { p: [x, 0.004, x * 0.46 + (q() - 0.5) * 1.1], s: [1, 1, 0.7 + q()] }); }), ...Array.from({ length: 6 }, (_, i) => xf(loft([{ y: 0, r: 0.12 }, { y: 0.05, r: 0.05 }], { n: 6 }), { p: [-1.5 + i * 0.6, 5.1, (-1.5 + i * 0.6) * 0.46] }))), { c: '#d6d2c2', v: 0.06, top: 0, surf: 'none' })]; };
/** Let fall by whoever lives here (0), or by the Canary (1): those are as long as an arm, and yellow. */
function feathers(v: number): Prop {
  const q = dice(v + 790), one = (k: number): Poly => { const l = 0.62 * k; return warp(block(0.13 * k, 0.012, l, { n: 4 }), (x, y, z) => { const t = z / l + 0.5; return [x * Math.sin(Math.min(1, t * 1.15 + 0.12) * Math.PI) ** 0.7, y + 0.1 * k * (t - 0.4) ** 2, z]; }); };
  const at = Array.from({ length: v ? 5 : 7 }, () => { const a = q() * TAU, d = 0.2 + q() * 1.2; return { r: [0.06 * (q() - 0.5), q() * TAU, 0.12 * (q() - 0.5)] as V3, p: [Math.sin(a) * d, 0.02 + q() * 0.02, Math.cos(a) * d] as V3, s: 0.7 + q() * 0.6 }; });
  return [part(join(...at.map((t) => xf(one(v ? 1.5 : 1), t))), { c: v ? (f) => (f.g % 3 ? '#e3bd3a' : '#f0d264') : (f) => (f.g % 3 ? '#cfc7b6' : '#8f8471'), v: 0.05, top: 0.06, surf: 'none' }), part(join(...at.map((t) => xf(block(0.012, 0.014, 0.8 * (v ? 1.5 : 1)), t))), ivory)];
}
/** Rolled up under the roof, a cord to each end: as large as a barn when it comes down. */
const tarpRoll = (): Prop => [part(xf(warp(loft([{ y: -3.2, r: 0.3 }, { y: 0, r: 0.4 }, { y: 3.2, r: 0.3 }], { n: 11 }), (x, y, z) => [x + 0.03 * Math.sin(y * 7), y, z - 0.1 * Math.cos(y * 0.5)]), { r: [0, 0, Math.PI / 2] }), sack), part(join(...[-2.6, -0.9, 0.9, 2.6].flatMap((x) => [xf(loft([{ y: -0.04, r: 0.42 }, { y: 0.04, r: 0.42 }], { n: 11, capTop: false, capBot: false }), { r: [0, 0, Math.PI / 2], p: [x, 0, -0.06] }), tube([[x, 0.36, 0], [x, 3, 0]], [0.025, 0.025], 4)])), { c: '#b09a6a', v: 0.08, surf: 'cloth' })];

/** Twigs, moss, a helmet the right way down, and an egg in it. In one the chick is out (2), in one there is nothing (3). */
function helmetNest(v: number): Prop {
  const q = dice(v + 800), sticks = Array.from({ length: 15 }, (_, i) => { const a = (i / 15) * TAU + q() * 0.3, r = 0.5 + q() * 0.14; return tube([[Math.sin(a - 0.5) * r, 0.05 + q() * 0.1, Math.cos(a - 0.5) * r], [Math.sin(a) * (r + 0.08), 0.12 + q() * 0.12, Math.cos(a) * (r + 0.08)], [Math.sin(a + 0.6) * r, 0.05 + q() * 0.16, Math.cos(a + 0.6) * r]], [0.02, 0.028, 0.014], 4); });
  const bowl = loft([{ y: 0.06, r: 0.13 }, { y: 0.14, r: 0.25 }, { y: 0.3, r: 0.29 }, { y: 0.34, r: 0.34 }], { n: 13, capTop: false }), egg = xf(loft([{ y: 0, r: 0.03 }, { y: 0.07, r: 0.13 }, { y: 0.17, r: 0.145 }, { y: 0.29, r: 0.09 }, { y: 0.34, r: 0.01 }], { n: 11 }), { p: [0.02, 0.17, 0], r: [0.24, 0, 0.18] });
  return [part(join(...sticks), twig), part(xf(bowl, { r: [0.06, 0, 0.1] }), v === 1 ? brass : iron), part(xf(rock(q, 0.25, { detail: 1, cuts: 0, rough: 0.1, squash: [1, 0.4, 1] }), { p: [0, 0.18, 0] }), moss),
    ...(v === 3 ? [] : v === 2 ? [part(join(xf(loft([{ y: 0, r: 0.12 }, { y: 0.1, r: 0.13 }, { y: 0.15, r: 0.09 }], { n: 9, capTop: false }), { p: [0.03, 0.18, 0], r: [0.2, 0, 0.3] }), xf(loft([{ y: 0, r: 0.1 }, { y: 0.09, r: 0.05 }], { n: 9, capTop: false }), { p: [0.5, 0.02, 0.36], r: [1.2, 0, 0.4] })), { c: '#ddd8ca', v: 0.04, top: 0.1, surf: 'none' })] : [part(egg, { c: (f) => (f.g % 5 === 0 ? '#b8ac96' : '#e2ddcf'), v: 0.03, top: 0.12, surf: 'none' })])];
}
const snowDrift = (v: number): Prop => { const q = dice(v + 810); return [part(join(xf(rock(q, 1.3, { detail: 2, cuts: 0, rough: 0.05, squash: [1.5, 0.3, 0.9] }), { p: [0, 0.02, 0] }), xf(rock(q, 0.7, { detail: 1, cuts: 0, rough: 0.05, squash: [1.4, 0.3, 1] }), { p: [1.2, 0, 0.5] })), snow)]; };
/** Rags on a pole. Whoever put it there wanted to know which way the wind was, and now one always knows. */
const windPole = (): Prop => { const rag = (y: number, l: number, c: string): Prop[number] => part(xf(warp(block(l, 0.26, 0.02, { n: 6 }), (x, by, z) => [x, by * (1 - 0.3 * (x / l + 0.5)), z + 0.07 * Math.sin(x * 7)]), { p: [l / 2 + 0.05, y, 0] }), { c, v: 0.08, surf: 'cloth', sway: (x) => x * 0.4 }); return [part(trunk(4.2, 0.07, 0.1, 7), old), rag(3.9, 1.2, '#8c3434'), rag(3.5, 0.9, '#b9a274'), part(join(...Array.from({ length: 5 }, (_, i) => xf(rock(dice(820 + i), 0.24, { detail: 1, cuts: 5 }), { p: [Math.sin(i * 1.3) * 0.26, 0.1, Math.cos(i * 1.3) * 0.26] }))), chalk)]; };
/** A tooth of the cliff, with snow on whatever is flat. */
function crag(v: number): Prop {
  const q = dice(v + 830), at = [[0, 0, 1.5, 2.7], [1.25, -0.3, 0.9, 1.7], [-1.2, -0.2, 0.8, 1.2]] as const;
  return [part(join(...at.map(([x, z, r, h], i) => xf(rock(q, r, { detail: 2, cuts: 8, rough: 0.07, squash: [0.9, h / r, 0.8] }), { p: [x, h * 0.45, z], r: [0.08 * (i - 1), q() * 3, 0.1 * (v - 1)] }))), { c: (f) => (f.ny > 0.62 ? '#eef2f5' : f.g % 4 === 0 ? '#a7a69b' : '#8b8b83'), v: 0.07, top: 0.08, surf: 'stone' })];
}
/** The mouth of the chimney, from outside: the last of the cliff, grown over a hole somebody dug from below. It looks along +z. */
function caveMouth(): Prop {
  const q = dice(850), lump = (x: number, y: number, r: number, h: number, z = -1.2): Poly => xf(rock(q, r, { detail: 2, cuts: 8, rough: 0.06, squash: [1, h / r, 0.9] }), { p: [x, y, z], r: [0, q() * 3, 0] });
  return [part(join(lump(-4.4, 1.6, 2.1, 3.6), lump(4.4, 1.4, 2.1, 3.2), lump(-3.3, 4.6, 1.5, 1.7), lump(3.2, 4.4, 1.5, 1.5), lump(-1.4, 5.5, 1.6, 1.2), lump(1.4, 5.6, 1.7, 1.3), lump(-6.6, 0.8, 1.6, 2), lump(6.4, 0.7, 1.5, 1.8), lump(0, 5.2, 1.5, 0.9, -2.6), lump(-3.7, 2.6, 1.7, 3.4, -2.9), lump(3.7, 2.5, 1.7, 3.3, -2.9)), { c: (f) => (f.ny > 0.6 ? '#eef2f5' : f.g % 4 === 0 ? '#a7a69b' : '#8b8b83'), v: 0.07, top: 0.08, surf: 'stone' }), part(join(...Array.from({ length: 6 }, (_, i) => xf(loft([{ y: -0.5 - q() * 0.7, r: 0.01 }, { y: 0, r: 0.09 }], { n: 6 }), { p: [-1.8 + i * 0.7, 4.35, 0.1 - q() * 0.5] }))), { c: '#dcecf5', v: 0.03, top: 0.1, surf: 'none' })];
}
/** Where the old workings breathe out: a ring of what is left of a shaft's timber, and black in the middle. */
function ventMouth(v: number): Prop {
  const q = dice(v + 840), n = 11;
  return [part(xf(loft([{ y: 0, r: 2.1 }, { y: 0.012, r: 2.1 }], { n: 22 }), { p: [0, 0.012, 0] }), DARK), part(join(...Array.from({ length: n }, (_, i) => { const a = (i / n) * TAU; return xf(block(1.28, 0.16 + q() * 0.08, 0.3, { bev: 0.03 }), { p: [Math.sin(a) * 2.25, 0.05, Math.cos(a) * 2.25], r: [0.06 * (q() - 0.5), a, 0.08 * (q() - 0.5)] }); })), old), part(join(...Array.from({ length: 6 }, (_, i) => { const x = -1.5 + i * 0.6; return xf(block(0.12, 0.06, 2 * Math.sqrt(Math.max(0.1, 4 - x * x))), { p: [x, 0.03, 0] }); })), iron)];
}
/** Strokes for shifts, an arrow, a bird somebody could draw (0); a man with a pick, and how tall he was (1). */
function chalkMarks(v: number): Prop {
  const s = (x: number, y: number, l: number, a: number, w = 0.03): Poly => xf(block(w, l, 0.008), { p: [x, y, 0.02], r: [0, 0, a] }), tally = (x: number, y: number): Poly[] => [0, 1, 2, 3].map((i) => s(x + i * 0.08, y, 0.26, 0.05 * (i - 1))).concat(s(x + 0.12, y, 0.4, 1.15));
  const bird = [s(0.9, 0.12, 0.36, 1.1), s(1.2, 0.12, 0.34, -1.1), s(1.05, 0.02, 0.16, 0.2), s(1.02, -0.12, 0.2, 0.5)], man = [s(0.9, 0.05, 0.4, 0.05), s(0.82, -0.28, 0.32, 0.3), s(1, -0.28, 0.32, -0.3), s(1.08, 0.16, 0.34, 1.1), s(1.3, 0.3, 0.4, 0.4), s(1.5, -0.04, 0.9, 0, 0.02), s(1.5, 0.42, 0.2, Math.PI / 2, 0.02)];
  return [part(join(...tally(-1.2, 0.3), ...tally(-0.7, 0.3), ...tally(-1.2, -0.12), ...(v ? man : [...tally(-0.7, -0.12), ...tally(-0.2, 0.3), ...bird])), CHALKED)];
}

export const PIT: Readonly<Record<string, Piece>> = {
  pit_set: { variants: 2, bake: true, build: pitSet }, pit_prop: { variants: 3, bake: true, build: pitProp }, rails: { hide: 46, build: rails }, mine_tub: { variants: 2, bake: true, build: mineTub }, tally_hooks: { variants: 2, bake: true, wall: true, build: tallies },
  lamp_shelf: { variants: 3, bake: true, wall: true, light: { c: [1, 0.62, 0.3], k: 1.2, reach: 8, up: 1.4, flame: 0.4, out: 0.5 }, build: lampShelf }, pit_lamp: { wall: true, light: { c: [1, 0.58, 0.25], k: 2.1, reach: 13, up: 0.1, flame: 0.75, out: 0.4 }, build: pitLamp },
  winch: { bake: true, build: winch }, sheave: { bake: true, build: sheave }, spoil_heap: { variants: 2, bake: true, build: spoilHeap }, prop_stack: { variants: 2, bake: true, build: propStack }, tool_rack: { variants: 2, wall: true, hide: 40, build: toolRack }, crib_kettle: { light: { c: [1, 0.5, 0.2], k: 1.1, reach: 6, up: 0.7, flame: 0.8, out: 0.5 }, build: cribKettle }, pit_pipe: { wall: true, hide: 50, build: pitPipe },
  great_cage: { bake: true, build: greatCage }, roost: { bake: true, build: roost }, feathers: { variants: 2, hide: 40, build: feathers }, tarp_roll: { bake: true, build: tarpRoll }, helmet_nest: { variants: 4, hide: 46, build: helmetNest }, snow_drift: { variants: 2, build: snowDrift }, wind_pole: { build: windPole }, crag: { variants: 3, bake: true, build: crag }, vent_mouth: { build: ventMouth }, cave_mouth: { bake: true, build: caveMouth }, chalk_marks: { variants: 2, wall: true, hide: 40, build: chalkMarks },
};
