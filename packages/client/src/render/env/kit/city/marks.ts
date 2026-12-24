import { mulberry32 } from '@frontier/shared';
import { block, cloth, join, loft, rock, tube, warp, xf, type Paint, type Poly, type V3 } from '../../../materials/geo/index.ts';
import { brass, door, iron, lit, plank, rope, stone, timber, type Detail } from '../carpentry.ts';
import { PAL } from '../palette.ts';
import { part, type Prop } from '../prop.ts';

/**
 * What a town is proud of, or has got used to: one thing in the middle of each, the same size to walk round (a circle of 1.3
 * metres), and never the same thing twice. Who comes back from far away knows by it where he is.
 */
const TAU = Math.PI * 2;
export const carved = (c: string, dark: string, surf: Paint['surf'] = 'stone'): Paint => ({ v: 0.05, top: 0.22, c: (f) => (f.g % 4 === 0 ? dark : c), surf });
/** A foot to put it on: two steps to sit on, a block, a plate. */
export const plinth = (h: number, d: Detail, c = '#a39a88', shade = '#857c6c', w = 1): Prop => [part(join(block(2.6, 0.56, 2.2, { y0: -0.3, bev: 0.06 }), block(2.2, 0.3, 1.8, { y0: 0.24, bev: 0.05 }), block(1.9 * w, h - 0.5, 1.3, { y0: 0.5, tx: 0.95, tz: 0.95, bev: 0.05 }), block(2.1 * w, 0.18, 1.5, { y0: h - 0.14, bev: 0.05 })), stone(4, c, shade)), ...(d ? [] : [part(xf(block(0.95, 0.42, 0.05), { p: [0, h * 0.6, 0.65] }), brass)])];
const ringed = (n: number, r: number, y: number, k: number, at: V3 = [0, 0, 0], a0 = 0): Poly => tube(Array.from({ length: n + 1 }, (_, i): V3 => { const a = a0 + (i / n) * TAU; return [at[0] + Math.sin(a) * r, at[1] + y, at[2] + Math.cos(a) * r]; }), [k], 4);

/** Reedwick: a door in its frame, and nothing on either side. It is locked. People knock all the same. */
export function markDoor(_v: number, d: Detail): Prop {
  const out: Prop = [part(join(block(2.6, 0.5, 2.2, { y0: -0.3, bev: 0.06 }), block(2.1, 0.3, 1.5, { y0: 0.18, bev: 0.05 })), plank)];
  out.push(...door(1.25, 2.6, [0, 0.46, 0]), part(join(...[-1, 1].map((s) => xf(block(0.34, 3.1, 0.42, { y0: 0.4, tx: 0.86 }), { p: [s * 0.95, 0, 0] })), xf(block(2.6, 0.32, 0.5, { bev: 0.06 }), { p: [0, 3.5, 0] }), xf(block(1.7, 0.26, 0.4, { bev: 0.05 }), { p: [0, 3.78, 0] })), { ...timber, c: '#5b4a35' }));
  // Eels up the posts, an eel's head over the lintel, and the knocker.
  out.push(part(join(...[-1, 1].map((s) => tube(Array.from({ length: d ? 7 : 17 }, (_, i): V3 => { const t = i / (d ? 6 : 16); return [s * (0.95 + Math.sin(t * 11) * 0.13), 0.7 + t * 2.7, 0.2 + Math.cos(t * 11) * 0.12]; }), [0.075, 0.07], d ? 4 : 6))), { c: '#4d5a3e', v: 0.08, top: 0.2, surf: 'timber' }), part(xf(join(xf(ringed(8, 0.13, 0, 0.026), { r: [Math.PI / 2, 0, 0] }), xf(block(0.12, 0.12, 0.08), { p: [0, 0.14, 0] })), { p: [0.1, 1.85, 0.12] }), brass));
  for (const s of [-1, 1]) out.push(part(xf(loft([{ y: -0.16, r: 0.1 }, { y: 0.13, r: 0.14 }], { n: 6 }), { p: [s * 1.2, 3.02, 0.1] }), { ...lit, glow: 1 }), part(xf(loft([{ y: 0.13, r: 0.18 }, { y: 0.32, r: 0.03 }], { n: 6 }), { p: [s * 1.2, 3.02, 0.1] }), iron));
  return out;
}

/** Rootholm: the stump they say was here first. It has a door, a knocker and, people will tell you, an opinion. */
export function markStump(_v: number, d: Detail): Prop {
  const r = mulberry32(23), n = d ? 8 : 16, bark: Paint = { c: (f) => (f.g % 3 ? '#5b4b36' : '#47392a'), v: 0.1, top: 0.12, surf: 'timber' }, moss: Paint = { c: '#5f7338', v: 0.12, top: 0.2, surf: 'turf' };
  const out: Prop = [part(warp(loft([{ y: -0.4, r: 1.9 }, { y: 0.15, r: 1.35 }, { y: 0.9, r: 1.08 }, { y: 1.9, r: 1.0 }, { y: 2.35, r: 1.08 }], { n }), (x, y, z) => { const a = Math.atan2(x, z), k = 1 + 0.1 * Math.sin(a * 5 + 1) + (y > 2 ? 0.05 * Math.sin(a * 3) : 0); return [x * k, y + (y > 2 ? 0.28 * Math.sin(a * 2 + 0.7) : 0), z * k]; }), bark), part(join(...[0.5, 1.6, 2.6, 3.9, 5.2].map((a) => tube([[Math.sin(a) * 0.8, 0.7, Math.cos(a) * 0.8], [Math.sin(a) * 1.35, 0.16, Math.cos(a) * 1.35], [Math.sin(a + 0.2) * 2.0, -0.12, Math.cos(a + 0.2) * 2.0]], [0.34, 0.24, 0.08], d ? 4 : 6))), bark)];
  out.push(part(loft([{ y: 2.2, r: 0.96 }, { y: 2.42, r: 0.92 }], { n }), { c: '#9a7d54', v: 0.12, surf: 'timber' }), part(join(...Array.from({ length: d ? 4 : 9 }, (_, i) => { const a = 0.95 + i * 0.53, y = 0.4 + r() * 1.9, q = y < 0.7 ? 1.25 : 1.04; return xf(rock(r, 0.3 + r() * 0.16, { detail: d ? 0 : 1, cuts: 0, squash: [1.2, 0.7, 0.4] }), { p: [Math.sin(a) * q, y, Math.cos(a) * q], r: [0, a, 0] }); })), moss));
  out.push(part(xf(loft([{ y: 0, rx: 0.42, rz: 0.05 }, { y: 0.8, rx: 0.42, rz: 0.05 }, { y: 1.1, rx: 0.3, rz: 0.05 }, { y: 1.2, rx: 0.08, rz: 0.05 }], { n: 8 }), { p: [0, 0.12, 1.24], r: [-0.12, 0, 0] }), { c: '#7a4a35', v: 0.08, surf: 'timber' }), part(join(xf(ringed(8, 0.09, 0, 0.022), { r: [Math.PI / 2, 0, 0], p: [0.05, 0.8, 1.27] }), xf(rock(r, 0.06, { detail: 0, cuts: 0 }), { p: [0.05, 0.9, 1.25] })), brass));
  // Two knots a hand's breadth over the door, where eyes would be.
  out.push(part(join(...[-1, 1].map((s) => xf(loft([{ y: 0, r: 0.19 }, { y: 0.1, r: 0.12 }], { n: 7 }), { r: [Math.PI / 2, 0, 0], p: [s * 0.34, 1.72, 0.92] }))), { c: '#3a2d20', v: 0.05 }), part(join(...[-1, 1].map((s) => xf(rock(r, 0.09, { detail: 1, cuts: 0 }), { p: [s * 0.34, 1.72, 1.02] }))), { ...lit, glow: 0.8 }));
  if (!d) for (const [x, y, z, k] of [[-0.95, 1.1, 0.55, 1], [-1.02, 1.35, 0.35, 0.7], [0.98, 0.75, 0.6, 0.85]] as const) out.push(part(xf(loft([{ y: -0.03, r: 0.24 * k }, { y: 0.05, r: 0.2 * k }, { y: 0.09, r: 0.03 }], { n: 8 }), { p: [x, y, z] }), { c: '#c08a4a', v: 0.08, top: 0.2 }));
  return out;
}

/** Gannet Haven: the bird itself, wings up, held down with four ropes and four stones like everything else here. */
export function markGannet(_v: number, d: Detail): Prop {
  const white = carved('#d9d6cb', '#c4c2b8'), r = mulberry32(9), top = 1.3, out: Prop = [...plinth(top, d, '#83868a', '#66696e')];
  out.push(part(xf(rock(r, 0.72, { detail: d ? 1 : 2, squash: [1.1, 0.5, 0.95] }), { p: [0, top + 0.16, 0] }), stone(4, '#6f7276', '#55585c')));
  const y = top + 0.5; out.push(part(join(loft([{ y, r: 0.12 }, { y: y + 0.3, rx: 0.3, rz: 0.36 }, { y: y + 0.85, rx: 0.32, rz: 0.36, z: 0.04 }, { y: y + 1.3, rx: 0.2, rz: 0.22, z: 0.12 }, { y: y + 1.65, r: 0.13, z: 0.16 }, { y: y + 1.9, rx: 0.15, rz: 0.17, z: 0.2 }, { y: y + 2.06, r: 0.06, z: 0.22 }], { n: d ? 6 : 10 }), xf(loft([{ y: 0, rx: 0.2, rz: 0.08 }, { y: 0.62, rx: 0.06, rz: 0.03 }], { n: 5 }), { p: [0, y + 0.36, -0.26], r: [-2.3, 0, 0] })), white));
  // Each wing three feathers deep, black where it ends.
  const wing = (s: number): Poly => { const pts: number[] = [], f: number[] = [], g: number[] = []; const L = [[0.18, 0.95, 0.02], [0.75, 1.55, -0.02], [1.35, 2.2, -0.08], [1.26, 1.98, -0.16], [0.98, 1.28, -0.12], [0.62, 0.72, -0.08], [0.24, 0.42, -0.02]]; for (const z of [0.05, -0.05]) for (const [a, b, c] of L) pts.push(s * a!, y + b!, c! + z); const m = L.length; for (let i = 1; i + 1 < m; i++) { const q = i % 2; if (s > 0) f.push(0, i, i + 1, m, m + i + 1, m + i); else f.push(0, i + 1, i, m, m + i, m + i + 1); g.push(q * 4 + 1, q * 4 + 1); } for (let i = 0; i < m; i++) { const j = (i + 1) % m; if (s > 0) f.push(i, m + i, m + j, i, m + j, j); else f.push(i, m + j, m + i, i, j, m + j); g.push(2, 2); } return { p: pts, f, g }; };
  out.push(part(join(wing(-1), wing(1)), white), part(join(...[-1, 1].map((s) => tube([[s * 1.28, y + 2.06, -0.11], [s * 1.46, y + 2.4, -0.11], [s * 1.66, y + 2.82, -0.12]], [0.15, 0.11, 0.01], 4, 0.5))), { c: '#33363a', v: 0.06, surf: 'stone' }), part(xf(loft([{ y: 0, rx: 0.07, rz: 0.08 }, { y: 0.42, r: 0.015 }], { n: 5 }), { p: [0, y + 1.88, 0.33], r: [1.85, 0, 0] }), { c: '#9db0b8', v: 0.05 }), part(xf(rock(r, 0.17, { detail: 1, cuts: 0 }), { p: [0, y + 1.94, 0.18] }), { c: '#c9a45c', v: 0.05 }));
  out.push(part(join(...[-1, 1].flatMap((s) => [-1, 1].map((k) => rope([[s * 0.5, y + 1.15, k * 0.08], [s * 0.95, top - 0.1, k * 0.72], [s * 1.05, 0.62, k * 0.86]], 0.028)))), { c: PAL.creamShade, surf: 'cloth' }), part(join(...[-1, 1].flatMap((s) => [-1, 1].map((k) => xf(rock(r, 0.19, { detail: 0, squash: [1, 0.85, 1] }), { p: [s * 1.05, 0.5, k * 0.86] })))), stone(4, '#7d8084', '#62656a')));
  return out;
}

/** Dawnhold and its towns: the noon bell. It says that the line holds. */
export function markBell(_v: number, d: Detail): Prop {
  const top = 0.95, out: Prop = [...plinth(top, d, '#b0a896', '#8f8777')], pale = stone(6, '#b0a896', '#968e7e');
  out.push(part(join(...[-1, 1].map((s) => xf(block(0.36, 2.9, 0.62, { y0: top, tx: 0.82, tz: 0.7, bev: 0.04 }), { p: [s * 0.98, 0, 0] })), xf(block(2.5, 0.34, 0.66, { bev: 0.06 }), { p: [0, top + 3.0, 0] }), xf(block(1.5, 0.24, 0.5, { bev: 0.05 }), { p: [0, top + 3.28, 0] })), pale), part(xf(loft([{ y: 0, r: 0.16 }, { y: 0.2, r: 0.3 }, { y: 0.42, r: 0.22 }, { y: 0.86, r: 0.02 }], { n: 6 }), { p: [0, top + 3.38, 0] }), brass));
  const by = top + 1.15; out.push(part(xf(loft([{ y: 0, r: 0.72 }, { y: 0.1, r: 0.7 }, { y: 0.26, r: 0.58 }, { y: 0.8, r: 0.44 }, { y: 1.15, r: 0.36 }, { y: 1.32, r: 0.16 }, { y: 1.42, r: 0.06 }], { n: d ? 8 : 18 }), { p: [0, by, 0] }), { ...brass, c: (f) => (f.y < by + 0.12 || (f.y > by + 0.78 && f.y < by + 0.9) ? '#c49a4c' : '#9a7436') }), part(join(tube([[0, by + 1.4, 0], [0, top + 2.95, 0]], [0.07, 0.07], 5), tube([[0, by + 0.4, 0], [0, by - 0.12, 0]], [0.03, 0.05], 5), xf(rock(mulberry32(2), 0.14, { detail: 1, cuts: 0 }), { p: [0, by - 0.12, 0] })), iron), part(rope([[0, by - 0.2, 0], [0.12, top + 0.55, 0.1], [0.05, top + 0.2, 0.16]], 0.025), { c: '#a4452c', surf: 'cloth' }));
  if (!d) for (const s of [-1, 1]) out.push(part(xf(cloth({ w0: 0.4, w1: 0.38, len: 1.5, cols: 2, rows: 3, thick: 0.02, hem: (u) => 0.18 * (1 - Math.abs(u)) }), { p: [s * 0.98, top + 2.7, 0.33] }), { c: (f) => (f.y > top + 2.45 ? '#b98f3c' : '#2c4a86'), v: 0.05, surf: 'cloth', sway: (_x, y) => (top + 2.7 - y) * 0.04 }));
  return out;
}

/** Stanmoor: the step. A Varrick fell down it, and it was the making of the family. */
export function markStep(_v: number, d: Detail): Prop {
  const s = stone(5, '#8a8272', '#696252'), out: Prop = [part(join(block(2.6, 0.5, 2.3, { y0: -0.3, bev: 0.06 }), ...[0, 1, 2, 3, 4].map((i) => xf(block(2.0 - i * 0.05, 0.36, 2.1 - i * 0.4, { y0: 0.2 + i * 0.36, bev: 0.04 }), { p: [0, 0, -i * 0.2] }))), s)];
  // Worn where everybody's foot goes, his helmet where it came to rest, and the horn he did not spill.
  out.push(part(xf(join(loft([{ y: 0, r: 0.34 }, { y: 0.14, r: 0.36 }, { y: 0.4, r: 0.26 }, { y: 0.54, r: 0.05 }], { n: d ? 7 : 12 }), ...[-1, 1].map((k) => tube([[k * 0.28, 0.2, 0], [k * 0.52, 0.3, 0], [k * 0.62, 0.58, 0.02]], [0.09, 0.07, 0.01], d ? 4 : 6))), { p: [0.5, 0.42, 0.92], r: [0.5, 0.4, 1.7] }), brass));
  const y = 2.0; out.push(part(join(...[-1, 1].map((k) => xf(join(loft([{ y: 0, rx: 0.15, rz: 0.36, z: 0.17 }, { y: 0.1, rx: 0.15, rz: 0.35, z: 0.17 }, { y: 0.24, rx: 0.13, rz: 0.18, z: 0.02 }, { y: 0.5, r: 0.13 }, { y: 0.92, r: 0.19 }, { y: 1.06, r: 0.21 }, { y: 1.0, r: 0.15 }], { n: d ? 6 : 10 })), k < 0 ? { p: [-0.22, y, -0.62] } : { p: [0.2, y + 0.12, -0.45], r: [-0.75, 0, 0.1] }))), brass), part(xf(block(0.95, 0.4, 0.05), { p: [0, 0.38, 1.1] }), brass));
  if (!d) out.push(part(join(...[-1, 1].flatMap((k) => [xf(loft([{ y: 0, r: 0.1 }, { y: 2.2, r: 0.08 }, { y: 2.42, r: 0.15 }, { y: 2.6, r: 0.05 }], { n: 6 }), { p: [k * 1.12, 0.1, -0.7] })])), timber), part(rope([[-1.12, 2.2, -0.7], [0, 1.95, -0.95], [1.12, 2.2, -0.7]], 0.035), { c: '#8a3a30', surf: 'cloth' }));
  return out;
}

/** Haysend: a horse of straw, new every autumn. It is burnt at midsummer, a long way from the houses. */
export function markHorse(_v: number, d: Detail): Prop {
  const straw: Paint = { c: (f) => (f.g % 3 ? '#b8954e' : '#9c7a3a'), v: 0.1, top: 0.2, surf: 'thatch' }, y = 1.9, out: Prop = [part(join(block(2.6, 0.42, 2.1, { y0: -0.2, bev: 0.05 }), xf(block(2.2, 0.2, 1.6, { y0: 0.2 }), {})), plank)], k = d ? 5 : 9;
  out.push(part(join(xf(loft([{ y: -0.95, r: 0.36 }, { y: -0.5, r: 0.5 }, { y: 0.3, r: 0.46 }, { y: 0.85, r: 0.5 }, { y: 1.02, r: 0.32 }], { n: k }), { r: [0, 0, -Math.PI / 2], p: [0, y, 0] }), tube([[0.72, y + 0.12, 0], [1.02, y + 0.75, 0], [1.12, y + 1.3, 0]], [0.42, 0.3, 0.24], k), xf(loft([{ y: -0.12, r: 0.22 }, { y: 0.25, r: 0.2 }, { y: 0.7, r: 0.13 }, { y: 0.78, r: 0.08 }], { n: k }), { p: [1.12, y + 1.36, 0], r: [0, 0, -1.95] }), ...([[-0.75, 0.26], [-0.68, -0.28], [0.7, 0.28], [0.62, -0.26]] as const).map(([x, z], i) => tube([[x, y - 0.2, z], [x + (i === 2 ? 0.42 : 0), y - 0.85, z], [x + (i === 2 ? 0.28 : 0.03), 0.42 + (i === 2 ? 0.45 : 0), z]], [0.27, 0.17, 0.15], d ? 4 : 7)), ...[-1, 1].map((s) => xf(loft([{ y: 0, r: 0.07 }, { y: 0.26, r: 0.01 }], { n: 4 }), { p: [1.06, y + 1.5, s * 0.12], r: [s * 0.2, 0, 0.1] }))), straw));
  // Bound with red cord, a mane of oat stalks, a bell nobody rings when there are clouds.
  out.push(part(join(...[-0.62, -0.1, 0.42].map((x) => xf(ringed(d ? 8 : 14, 0.505, 0, 0.035), { r: [0, 0, Math.PI / 2], p: [x, y, 0] })), ...([[-0.75, 0.26], [-0.68, -0.28], [0.62, -0.26]] as const).map(([x, z]) => ringed(7, 0.17, 0.95, 0.03, [x, 0, z])), xf(ringed(9, 0.3, 0, 0.035), { r: [0, 0, -0.35], p: [0.99, y + 0.72, 0] })), { c: '#9a3d2c', v: 0.05, surf: 'cloth' }));
  out.push(part(join(...Array.from({ length: d ? 5 : 11 }, (_, i) => { const t = i / (d ? 4 : 10); return xf(loft([{ y: 0, r: 0.05 }, { y: 0.42, r: 0.1 }, { y: 0.5, r: 0.02 }], { n: 4 }), { p: [0.55 + t * 0.52, y + 0.42 + t * 1.12, 0], r: [((i % 3) - 1) * 0.4, 0, 0.9 - t * 0.2] }); }), tube([[-0.95, y + 0.2, 0], [-1.22, y - 0.05, 0.06], [-1.18, y - 0.85, 0.1]], [0.1, 0.16, 0.05], 5)), { ...straw, c: '#cdb06a' }), part(xf(loft([{ y: 0.14, r: 0.03 }, { y: 0.1, r: 0.08 }, { y: -0.08, r: 0.13 }], { n: 7 }), { p: [1.12, y + 0.42, 0.24] }), brass));
  return out;
}

/** Verdance: the carp on the post that says how high the water stood, and in which year nobody laughed about it. */
export function markCarp(_v: number, d: Detail): Prop {
  const jade: Paint = { c: (f) => (f.g % 3 ? '#4f9079' : '#3c7565'), v: 0.08, top: 0.25, surf: 'none' }, out: Prop = [...plinth(0.85, d, '#7a8272', '#5e6658', 0.8)];
  out.push(part(xf(block(0.42, 2.6, 0.42, { y0: 0.8, tx: 0.86, tz: 0.86 }), {}), { ...timber, c: '#6a5236' }), part(join(...[1.15, 1.5, 1.9, 2.15, 2.75, 3.1].map((y, i) => xf(block(0.5 + (i % 2) * 0.12, 0.07, 0.5 + (i % 2) * 0.12), { p: [0, y, 0] }))), { c: '#c9a45c', v: 0.08, surf: 'none' }));
  // It leaps: tail down by the post, head to the sky.
  const path: V3[] = [[-0.55, 2.55, 0.1], [-0.62, 3.05, 0.08], [-0.42, 3.55, 0.02], [0.02, 3.95, 0], [0.5, 4.22, 0], [0.86, 4.32, 0]];
  out.push(part(tube(path, [0.1, 0.27, 0.42, 0.46, 0.34, 0.12], d ? 6 : 10), jade), part(join(xf(block(0.06, 0.95, 0.62, { tz: 0.35 }), { p: [-0.62, 2.18, 0.1], r: [0, 0, 0.35] }), xf(block(0.95, 0.42, 0.05, { tx: 0.5 }), { p: [-0.36, 4.06, 0], r: [0, 0, 0.75] }), ...[-1, 1].map((s) => xf(block(0.4, 0.34, 0.05, { tx: 0.6 }), { p: [0.05, 3.62, s * 0.42], r: [s * 0.8, 0.3, 0.5] }))), { ...jade, c: '#c98a3c' }), part(join(...[-1, 1].map((s) => xf(rock(mulberry32(4), 0.075, { detail: 1, cuts: 0 }), { p: [0.58, 4.36, s * 0.24] }))), { c: '#f0d890', glow: 0.5 }));
  if (!d) out.push(part(join(...[-1, 1].map((s) => tube([[0.86, 4.3, s * 0.08], [1.05, 4.18, s * 0.18], [1.12, 3.95, s * 0.24]], [0.025, 0.02, 0.006], 4))), { c: '#c98a3c' }), part(join(...[0, 1, 2, 3, 4, 5].map((i) => { const a = (i / 6) * TAU; return tube([[Math.sin(a) * 0.35, 0.9, Math.cos(a) * 0.35], [Math.sin(a) * 0.72, 1.35, Math.cos(a) * 0.62], [Math.sin(a) * 1.05, 1.02, Math.cos(a) * 0.9]], [0.06, 0.05, 0.01], 4); })), { c: '#9ec2c4', v: 0.06, top: 0.3 }));
  return out;
}

/** Saltgate: the scales. On the one side a block of salt, on the other the king's weight in promises. */
export function markScales(_v: number, d: Detail): Prop {
  const out: Prop = [...plinth(0.9, d, '#b59c74', '#92794f')], y = 3.7, tilt = 0.2;
  out.push(part(join(loft([{ y: 0.85, r: 0.36 }, { y: 1.05, r: 0.2 }, { y: 2.2, r: 0.13 }, { y: y - 0.1, r: 0.1 }, { y: y + 0.12, r: 0.17 }, { y: y + 0.5, r: 0.02 }], { n: d ? 6 : 10 }), xf(block(2.5, 0.12, 0.13, { bev: 0.02 }), { p: [0, y, 0], r: [0, 0, tilt] })), brass));
  for (const s of [-1, 1]) {
    const px = s * 1.18 * Math.cos(tilt), py = y + s * 1.18 * Math.sin(tilt), low = py - 1.55; out.push(part(join(...[0, 1, 2].map((i) => { const a = (i / 3) * TAU + 0.5; return tube([[px, py, 0], [px + Math.sin(a) * 0.42, low, Math.cos(a) * 0.42]], [0.016, 0.016], 3); })), iron), part(xf(loft([{ y: -0.12, r: 0.2 }, { y: 0, r: 0.42 }, { y: 0.05, r: 0.46 }, { y: 0.02, r: 0.4 }], { n: d ? 8 : 14 }), { p: [px, low, 0] }), brass));
    out.push(s < 0 ? part(xf(block(0.5, 0.42, 0.48, { y0: 0, tx: 0.92, tz: 0.9, bev: 0.04 }), { p: [px, low + 0.02, 0], r: [0, 0.4, 0] }), { c: '#ddd3c8', v: 0.05, top: 0.3 }) : part(join(...[0, 1, 2].map((i) => xf(loft([{ y: 0, r: 0.045 }, { y: 0.34 + i * 0.05, r: 0.05 }], { n: 6 }), { p: [px + (i - 1) * 0.1, low + 0.09 + i * 0.03, 0.02], r: [Math.PI / 2, 0.3 * i, 0] }))), { c: '#c8b48c', v: 0.05 }));
  }
  if (!d) out.push(part(join(...[[-0.8, 0.5, 0.75], [0.72, 0.5, 0.7], [-0.45, 0.5, 0.86]].map(([x, yy, z], i) => xf(rock(mulberry32(i + 3), 0.2, { detail: 0, squash: [1.2, 0.7, 1] }), { p: [x!, yy! + 0.05, z!] }))), { c: '#d6ccc2', v: 0.06, top: 0.3 }));
  return out;
}

/** Hearthmere: the four hundred and first hearth. Who has none of his own sits at this one. */
export function markHearth(_v: number, d: Detail): Prop {
  const s = stone(5, '#7a776f', '#5c5a54'), r = mulberry32(12), out: Prop = [part(join(block(2.6, 0.5, 2.4, { y0: -0.3, bev: 0.06 }), xf(block(2.2, 0.36, 0.7, { y0: 0.2, bev: 0.04 }), { p: [0, 0, 0.55] }), xf(block(2.0, 2.0, 0.42, { y0: 0.2, tx: 0.9 }), { p: [0, 0, -0.75] }), ...[-1, 1].map((k) => xf(block(0.42, 1.55, 1.2, { y0: 0.2, tx: 0.9 }), { p: [k * 0.86, 0, -0.25] })), xf(block(2.35, 0.26, 1.35, { bev: 0.05 }), { p: [0, 1.84, -0.28] }), xf(block(1.35, 2.3, 0.8, { y0: 1.9, tx: 0.6, tz: 0.72 }), { p: [0, 0, -0.52] }), xf(block(1.02, 0.2, 0.8, { bev: 0.04 }), { p: [0, 4.2, -0.52] })), s)];
  out.push(part(join(...[-0.3, 0, 0.32].map((x, i) => xf(loft([{ y: -0.42, r: 0.1 }, { y: 0.42, r: 0.09 }], { n: 6 }), { p: [x, 0.42 + (i % 2) * 0.12, -0.1], r: [1.35, i * 0.9, 0] }))), { ...timber, c: '#2f241d' }), part(join(...[[-0.2, 0.75, 0], [0.12, 1.0, 1], [0.34, 0.62, 2]].map(([x, h, k]) => xf(loft([{ y: 0, r: 0.16 }, { y: h! * 0.4, r: 0.19 }, { y: h!, r: 0.015 }], { n: 5 }), { p: [x!, 0.45, -0.1 + k! * 0.03] }))), { c: (f) => (f.y > 1.0 ? '#ffd070' : '#ff8a2c'), glow: 1.4, v: 0, surf: 'none', sway: (_x, y) => Math.max(0, y - 0.5) * 0.14 }));
  if (!d) out.push(part(join(tube([[-0.62, 1.5, 0.1], [0.1, 1.5, 0.12]], [0.035, 0.035], 4), xf(loft([{ y: -0.2, r: 0.12 }, { y: 0, r: 0.22 }, { y: 0.16, r: 0.18 }, { y: 0.2, r: 0.2 }], { n: 9 }), { p: [0.02, 1.22, 0.12] })), iron), part(xf(cloth({ w0: 1.7, w1: 1.66, len: 0.7, cols: 4, rows: 2, thick: 0.03 }), { r: [-1.32, 0, 0], p: [0, 0.6, 0.35] }), { c: (f) => ['#33505c', '#7a2f2a', '#b7a98a'][f.g % 3]!, v: 0.06, surf: 'cloth' }), part(join(...Array.from({ length: 6 }, (_, i) => xf(rock(r, 0.14, { detail: 0 }), { p: [-0.9 + i * 0.36, 2.02, 0.22] }))), { c: '#dfe6ea', v: 0.04, top: 0.3 }));
  return out;
}

/** Candlecross: the candle. It has never gone out, and nobody asks who sees to it. */
export function markCandle(_v: number, d: Detail): Prop {
  const wax: Paint = { c: (f) => (f.g % 5 ? '#cdbf9f' : '#b8a884'), v: 0.05, top: 0.15, glow: 0.12, surf: 'none' }, r = mulberry32(31), out: Prop = [...plinth(0.9, d, '#6a686e', '#4d4b52')], h = 3.6;
  out.push(part(warp(loft([{ y: 0.85, r: 0.78 }, { y: 1.05, r: 0.56 }, { y: 2.2, r: 0.5 }, { y: h - 0.1, r: 0.48 }, { y: h, r: 0.42 }, { y: h - 0.14, r: 0.3 }], { n: d ? 8 : 14 }), (x, y, z) => { const a = Math.atan2(x, z); return [x * (1 + 0.05 * Math.sin(a * 4)), y + (y > h - 0.3 ? 0.1 * Math.sin(a * 2 + 1) : 0), z * (1 + 0.05 * Math.cos(a * 3))]; }), wax));
  out.push(part(join(...Array.from({ length: d ? 5 : 12 }, (_, i) => { const a = i * 2.4 + 0.3, l = 0.5 + r() * 1.9, k = 0.05 + r() * 0.05; return tube([[Math.sin(a) * 0.46, h - 0.05, Math.cos(a) * 0.46], [Math.sin(a) * 0.52, h - l * 0.5, Math.cos(a) * 0.52], [Math.sin(a) * 0.54, h - l, Math.cos(a) * 0.54]], [k * 0.7, k, k * 1.5], d ? 4 : 5); })), wax), part(tube([[0, h - 0.2, 0], [0.02, h + 0.2, 0.01]], [0.03, 0.022], 4), { c: '#2a2320' }), part(xf(loft([{ y: 0, r: 0.07 }, { y: 0.22, r: 0.17 }, { y: 0.55, r: 0.08 }, { y: 0.82, r: 0.008 }], { n: d ? 5 : 8 }), { p: [0.02, h + 0.1, 0.01] }), { c: (f) => (f.y > h + 0.42 ? '#ffe3a0' : '#ffb347'), glow: 1.5, v: 0, surf: 'none', sway: (_x, y) => Math.max(0, y - h) * 0.08 }));
  // The small ones round it are for people.
  if (!d) out.push(part(join(...Array.from({ length: 13 }, (_, i) => { const a = i * 0.49, q = 0.98 + (i % 3) * 0.1; return xf(loft([{ y: 0, r: 0.055 }, { y: 0.16 + r() * 0.24, r: 0.045 }], { n: 5 }), { p: [Math.sin(a) * q, 0.5, Math.cos(a) * q * 0.8] }); })), wax), part(join(...Array.from({ length: 13 }, (_, i) => { const a = i * 0.49, q = 0.98 + (i % 3) * 0.1; return xf(loft([{ y: 0, r: 0.03 }, { y: 0.12, r: 0.004 }], { n: 4 }), { p: [Math.sin(a) * q, 0.86, Math.cos(a) * q * 0.8] }); })), { c: '#ffc860', glow: 1.3, v: 0, surf: 'none' }));
  return out;
}

/** Rimewatch: a ladle from the palace below. It came up by itself, in a hard spring. */
export function markLadle(_v: number, d: Detail): Prop {
  const r = mulberry32(6), ice: Paint = { c: (f) => (f.g % 3 ? '#a9c6d2' : '#8fb0c0'), v: 0.07, top: 0.3, surf: 'none' }, out: Prop = [part(join(xf(rock(r, 1.2, { detail: d ? 1 : 2, squash: [1.05, 0.62, 0.95] }), { p: [0, 0.3, 0] }), xf(rock(r, 0.6, { detail: 1, squash: [1, 1.2, 0.8] }), { p: [-0.6, 0.75, 0.2] }), ...(d ? [] : [0, 1, 2, 3].map((i) => xf(loft([{ y: 0, r: 0.2 }, { y: 0.8 + r() * 0.5, r: 0.02 }], { n: 5 }), { p: [Math.sin(i * 1.9) * 0.8, 0.5, Math.cos(i * 1.9) * 0.7], r: [Math.cos(i * 1.9) * 0.4, 0, -Math.sin(i * 1.9) * 0.4] })))), ice)];
  const silver: Paint = { c: (f) => (f.g % 4 ? '#8e979c' : '#a5adb0'), v: 0.05, top: 0.28, surf: 'metal' };
  out.push(part(xf(join(tube([[0, 0.2, 0], [0.02, 2.4, 0], [0.05, 3.4, 0.02], [0.24, 3.85, 0.02]], [0.1, 0.085, 0.09, 0.08], d ? 5 : 8), xf(loft([{ y: -0.48, r: 0.12 }, { y: -0.36, r: 0.42 }, { y: -0.08, r: 0.62 }, { y: 0.12, r: 0.66 }, { y: 0.16, r: 0.7 }, { y: 0.12, r: 0.6 }, { y: -0.2, r: 0.42 }], { n: d ? 8 : 16, capTop: true }), { p: [0.84, 4.05, 0.02], r: [0, 0, -0.35] }), xf(ringed(d ? 7 : 12, 0.15, 0, 0.045), { r: [Math.PI / 2, 0, 0], p: [0, 1.3, 0] })), { r: [0, 0.5, -0.09] }), silver));
  if (!d) out.push(part(join(...[0, 1, 2, 3, 4].map((i) => xf(loft([{ y: 0, r: 0.035 }, { y: -0.3 - (i % 3) * 0.13, r: 0.004 }], { n: 4 }), { p: [0.55 + Math.sin(i) * 0.45, 3.7 + i * 0.03, -0.35 + Math.cos(i * 2) * 0.35] }))), ice));
  return out;
}

/** Slagholm: the jug. It is somebody's grandmother. Do be careful. */
export function markJug(_v: number, d: Detail): Prop {
  const glaze: Paint = { c: (f) => (f.y > 2.55 && f.y < 2.85 ? '#a8642c' : f.g % 5 ? '#3f3a3e' : '#544a4a'), v: 0.07, top: 0.28, surf: 'none' }, out: Prop = [...plinth(1.0, d, '#5a5457', '#403c40')], n = d ? 9 : 18;
  out.push(part(xf(loft([{ y: 0, r: 0.42 }, { y: 0.12, r: 0.5 }, { y: 0.6, r: 0.82 }, { y: 1.15, r: 0.92 }, { y: 1.7, r: 0.72 }, { y: 2.05, r: 0.4 }, { y: 2.45, r: 0.36 }, { y: 2.62, r: 0.5 }, { y: 2.56, r: 0.36 }, { y: 2.2, r: 0.26 }], { n }), { p: [0, 1.0, 0] }), glaze), part(join(...[-1, 1].map((s) => tube([[s * 0.36, 3.3, 0], [s * 0.86, 3.35, 0], [s * 1.06, 2.95, 0], [s * 0.78, 2.45, 0]], [0.08, 0.075, 0.08, 0.09], d ? 4 : 7))), glaze));
  // Her name and her face, both from memory, and she is still warm.
  out.push(part(xf(loft([{ y: 0, r: 0.31 }, { y: 0.02, r: 0.28 }], { n: 9 }), { p: [0, 3.36, 0] }), { c: '#ff7a2a', glow: 1.3, v: 0.1, surf: 'none' }));
  if (!d) out.push(part(join(...[-1, 1].map((s) => tube([[s * 0.14, 2.32, 0.88], [s * 0.26, 2.38, 0.85], [s * 0.36, 2.3, 0.8]], [0.022], 4)), tube([[-0.16, 1.94, 0.9], [0, 1.88, 0.94], [0.16, 1.94, 0.9]], [0.024], 4), tube([[0, 2.24, 0.93], [0.05, 2.08, 0.97], [-0.02, 2.05, 0.96]], [0.022], 4)), { c: '#ff8f3a', glow: 0.9, v: 0, surf: 'none' }), part(rope([[-0.4, 3.12, 0], [0, 3.05, 0.42], [0.4, 3.12, 0]], 0.03), { c: '#a4452c', surf: 'cloth' }));
  return out;
}

/** Highanvil: the anvil the sky works on. Touch the ground first. */
export function markAnvil(_v: number, d: Detail): Prop {
  const out: Prop = [...plinth(1.05, d, '#6d7480', '#525863')], y = 1.05, steel: Paint = { c: (f) => (f.g % 4 ? '#4a5058' : '#5d646d'), v: 0.05, top: 0.3, surf: 'metal' };
  out.push(part(join(xf(block(1.3, 0.24, 0.9, { y0: y, tx: 0.8, tz: 0.8, bev: 0.04 }), {}), xf(block(0.72, 0.6, 0.52, { y0: y + 0.2 }), {}), xf(block(1.7, 0.42, 0.72, { y0: y + 0.74, bev: 0.05 }), { p: [-0.12, 0, 0] }), xf(loft([{ y: 0, rx: 0.2, rz: 0.34 }, { y: 0.45, rx: 0.15, rz: 0.22 }, { y: 0.95, r: 0.03 }], { n: d ? 6 : 10 }), { p: [0.68, y + 0.98, 0], r: [0, 0, -1.45] })), steel));
  // The rod, and what came down it last night.
  out.push(part(join(tube([[-0.45, y + 1.1, 0], [-0.45, 5.0, 0]], [0.055, 0.03], 5), xf(rock(mulberry32(3), 0.15, { detail: 1, cuts: 0 }), { p: [-0.45, 4.1, 0] }), ...[0, 1, 2].map((i) => tube([[-0.45, 4.75, 0], [-0.45 + Math.sin(i * 2.1) * 0.3, 5.1, Math.cos(i * 2.1) * 0.3]], [0.022, 0.008], 4))), { ...brass, c: '#6fa08c' }), part(join(...[[[-0.3, y + 1.17, 0.2], [0.05, y + 1.2, 0.05], [0.2, y + 1.17, 0.24], [0.62, y + 1.2, 0.02]], [[-0.55, y + 1.17, -0.2], [-0.7, y + 1.18, 0.12], [-0.9, y + 1.17, 0.05]], [[-0.42, 3.2, 0.06], [-0.3, 2.9, 0.12], [-0.5, 2.62, 0.08], [-0.38, 2.3, 0.1]]].map((p) => tube(p as unknown as V3[], [0.03, 0.02], 3))), { c: '#a8d4ff', glow: 1.5, v: 0, surf: 'none' }));
  if (!d) out.push(part(xf(join(tube([[0, 0, 0], [0, 1.15, 0]], [0.05, 0.045], 6), xf(block(0.52, 0.3, 0.3, { bev: 0.04 }), { p: [0, 1.2, 0] })), { p: [1.05, 0.5, 0.55], r: [0.12, 0, -0.32] }), { ...steel, c: '#6b5238' }));
  return out;
}

/** Drakewatch: asleep since before the town. Somebody puts a pot of soup out for it, and the pot comes back empty. */
export function markWhelp(_v: number, d: Detail): Prop {
  const hide: Paint = { c: (f) => (f.g % 3 ? '#8d6a55' : '#75553f'), v: 0.08, top: 0.22, surf: 'stone' }, bone: Paint = { c: '#c9bb9b', v: 0.05, top: 0.15 }, out: Prop = [part(join(block(2.6, 0.5, 2.4, { y0: -0.3, bev: 0.06 }), block(2.2, 0.3, 2.0, { y0: 0.18, bev: 0.05 })), stone(4, '#85715f', '#65554a'))], n = d ? 9 : 20, k = d ? 5 : 9;
  // Curled up like a cat: once round, chin on the tail.
  const at = (t: number): V3 => { const a = -0.4 + t * 5.6, q = 0.82 - t * 0.12; return [Math.sin(a) * q, 0.72 + Math.sin(t * Math.PI) * 0.2, Math.cos(a) * q * 0.86]; }, R = (t: number): number => (t < 0.55 ? 0.12 + Math.sin((t / 0.55) * Math.PI * 0.5) * 0.36 : 0.48 - ((t - 0.55) / 0.45) * 0.26);
  const spine = Array.from({ length: n + 1 }, (_, i) => at(i / n)); out.push(part(tube(spine, spine.map((_, i) => R(i / n)), k), hide));
  const [hx, hy, hz] = at(1); out.push(part(join(xf(loft([{ y: -0.2, r: 0.2 }, { y: 0.1, rx: 0.27, rz: 0.22 }, { y: 0.45, rx: 0.19, rz: 0.15 }, { y: 0.72, rx: 0.13, rz: 0.1 }, { y: 0.78, r: 0.05 }], { n: k }), { p: [hx, hy + 0.02, hz], r: [1.5, 0, 0], }), xf(rock(mulberry32(8), 0.62, { detail: d ? 1 : 2, cuts: 0, squash: [1, 0.8, 0.9] }), { p: [-0.05, 0.8, 0.02] })), hide));
  out.push(part(join(...[-1, 1].map((s) => tube([[hx + s * 0.14, hy + 0.12, hz - 0.1], [hx + s * 0.26, hy + 0.36, hz - 0.32], [hx + s * 0.24, hy + 0.5, hz - 0.6]], [0.06, 0.045, 0.01], 5)), ...Array.from({ length: d ? 5 : 11 }, (_, i) => { const t = 0.12 + (i / (d ? 5 : 11)) * 0.78, p = at(t); return xf(loft([{ y: 0, rx: 0.05, rz: 0.1 }, { y: 0.16 + Math.sin(t * Math.PI) * 0.12, r: 0.01 }], { n: 4 }), { p: [p[0], p[1] + R(t) * 0.9, p[2]] }); })), bone));
  // Its wings folded like umbrellas, and the pot.
  if (!d) out.push(part(join(...[-1, 1].flatMap((s) => [0, 1, 2].map((i) => tube([[0.12 + s * 0.3, 1.3, -0.5 + i * 0.04], [-0.12 + s * 0.42, 1.36 - i * 0.05, 0.1 + i * 0.1], [-0.3 + s * 0.4 + i * 0.12, 1.12 - i * 0.05, 0.62 - i * 0.12]], [0.05, 0.13 - i * 0.02, 0.02], 5, 0.55)))), { c: '#a5623f', v: 0.1, surf: 'cloth' }), part(xf(join(loft([{ y: 0, r: 0.16 }, { y: 0.12, r: 0.24 }, { y: 0.28, r: 0.2 }, { y: 0.3, r: 0.23 }], { n: 9 })), { p: [0.95, 0.48, 0.92] }), iron));
  return out;
}

/** Edge, which was Midmost: the founder, as far as he goes. The other half is said to be standing somewhere, too. */
export function markHalf(_v: number, d: Detail): Prop {
  const s = carved('#8f8a96', '#79747f'), out: Prop = [...plinth(1.4, d, '#77737f', '#5c5864')], n = d ? 8 : 12, y = 1.4;
  /** Everything right of the cut goes to the cut. */
  const cut = (p: Poly): Poly => warp(p, (x, yy, z) => [Math.min(x, 0.02 + Math.sin(yy * 5) * 0.03), yy, z]);
  out.push(part(cut(join(loft([{ y, rx: 0.62, rz: 0.56 }, { y: y + 1.0, rx: 0.44, rz: 0.38 }, { y: y + 1.9, rx: 0.56, rz: 0.36 }, { y: y + 2.15, r: 0.2 }, { y: y + 2.45, rx: 0.24, rz: 0.26 }, { y: y + 2.72, r: 0.1 }], { n }), tube([[-0.48, y + 1.85, 0], [-0.68, y + 2.5, 0.16], [-0.6, y + 3.1, 0.28]], [0.17, 0.14, 0.11], d ? 4 : 6))), s));
  // Where the rest went the stone is as smooth as glass, and not quite dark.
  out.push(part(join(xf(block(0.05, 1.85, 0.62, { y0: y + 0.05, tz: 0.8 }), { p: [0.03, 0, 0] }), xf(block(0.05, 0.62, 0.4, { y0: y + 2.05 }), { p: [0.03, 0, 0] })), { c: '#8a6fd0', glow: 0.55, v: 0.12, surf: 'none' }), part(xf(rock(mulberry32(3), 0.22, { detail: d ? 0 : 1, cuts: 0 }), { p: [-0.6, y + 3.32, 0.28] }), { ...lit, glow: 1 }));
  if (!d) out.push(part(join(...[0, 1, 2, 3, 4, 5].map((i) => xf(rock(mulberry32(i + 50), 0.08 + (i % 3) * 0.05, { detail: 0 }), { p: [0.35 + i * 0.13, y + 0.5 + i * 0.42, Math.sin(i * 2.2) * 0.25] }))), { ...s, glow: 0.05 }));
  return out;
}
