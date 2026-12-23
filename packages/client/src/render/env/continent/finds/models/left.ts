import { mulberry32 } from '@frontier/shared';
import { block, cloth, join, loft, rock, tube, warp, xf, type Poly, type V3 } from '../../../../materials/geo/index.ts';
import { iron, plank, timber, type Detail } from '../../../kit/carpentry.ts';
import { part, type Prop } from '../../../kit/prop.ts';
import { bony, sacking, wheel } from '../../../kit/vale/street.ts';
import { HOST_GREY, HOST_WHITE, TAU, flag, hand, logs, pile, plankOf, pole, rag, rope, rough, stuffOf } from './dress.ts';

/** What people have left behind, on purpose or not: wagons, boats, boxes, themselves. */

const PENNANTS = ['#a8402f', '#c08a2c', '#cfc6ae', '#3f6d86'] as const;
/** A rag on a tall pole: somebody wants something here to be found. Seen over a hedge from a hundred metres. */
export function pennant(v: number, d: Detail): Prop {
  const c = PENNANTS[v % 4]!, out: Prop = [part(pole(5.4, 0.055, 0.025), timber), part(flag(0.62, 1.5, [0.12, 5.05, 0.1], 0.35), { ...rag(c), sway: (x) => Math.max(0, x) * 0.32 })];
  if (!d) out.push(part(pile(mulberry32(v + 5), 3, 0.42, 0.3), rough(stuffOf(0), 0.4)), part(flag(0.3, 0.7, [0.12, 4.3, 0.1], -0.5), { ...rag(c), sway: (x) => Math.max(0, x) * 0.4 }));
  return out;
}

export function cairn(v: number, d: Detail): Prop {
  const r = mulberry32(v * 7 + 3), u = stuffOf(v), out: Prop = [part(pile(r, d ? 4 : 7, 0.78, 1.5), rough(u, 1.4))];
  if (!d) { const ring: Poly[] = []; for (let i = 0; i < 5; i++) { const a = i * 1.4 + r(); ring.push(xf(rock(r, 0.16 + r() * 0.12, { detail: 0, cuts: 4 }), { p: [Math.sin(a) * (0.8 + r() * 0.2), 0.08, Math.cos(a) * (0.8 + r() * 0.2)] })); } out.push(part(join(...ring), rough(u, 0.4))); }
  return out;
}

/** A wagon of the Host's train, down on one wheel, the grey tilt torn and the white hand still on it. */
export function hostWagon(v: number, d: Detail): Prop {
  const tip: V3 = [0.05, 0, v % 2 ? 0.17 : -0.15], up = (p: Poly): Poly => xf(p, { r: tip, p: [0, 0, 0] });
  const out: Prop = [
    part(up(join(plankOf(1.9, 0.12, 3.9, [0, 0.82, 0]), ...[-1, 1].map((s) => plankOf(0.1, 0.62, 3.9, [s * 0.95, 1.12, 0], [0, 0, -s * 0.12])), plankOf(1.9, 0.55, 0.1, [0, 1.1, -1.95]))), plank),
    part(up(join(xf(block(0.16, 0.16, 4.3), { p: [0, 0.68, 0] }), plankOf(2.5, 0.13, 0.13, [0, 0.62, 1.25]), plankOf(2.5, 0.13, 0.13, [0, 0.62, -1.25]), tube([[0, 0.7, 2.1], [0.2, 0.3, 3.1], [0.35, 0.08, 4]], [0.07, 0.06, 0.05], 5))), timber),
    part(join(...([[-1.22, 1.25], [1.22, 1.25], [v % 2 ? 1.22 : -1.22, -1.25]] as const).map(([x, z]) => up(xf(wheel(0.62, 0.1), { p: [x, 0.62, z] })))), logs('#4a3a2c')),
    part(xf(wheel(0.62, 0.1), { p: [v % 2 ? -1.7 : 1.7, 0.1, -1.7], r: [0.1, 0.5, 1.45] }), logs('#4a3a2c')),
  ];
  const hoops = [-1.5, -0.4, 0.7], bow = (z: number): Poly => tube(Array.from({ length: 7 }, (_, i): V3 => { const a = (i / 6) * Math.PI; return [Math.cos(a) * 1.0, 1.35 + Math.sin(a) * 1.05, z]; }), Array.from({ length: 7 }, () => 0.035), 4);
  out.push(part(up(join(...hoops.map(bow))), timber));
  // The tilt covers the back two thirds, and ends in rags.
  const n = d ? 6 : 12, sheet: Poly = { p: [], f: [], g: [] };
  for (const off of [0, 0.03]) for (let k = 0; k <= 4; k++) for (let i = 0; i <= n; i++) { const a = (i / n) * Math.PI, z = -1.75 + k * 0.62 + (k === 4 ? Math.sin(i * 2.7) * 0.28 : 0), sag = 0.05 * Math.sin(k * 1.57) ** 2; sheet.p.push(Math.cos(a) * (1.03 + off - sag), 1.33 + Math.sin(a) * (1.08 + off - sag), z); }
  const w = n + 1, half = w * 5;
  for (let k = 0; k < 4; k++) for (let i = 0; i < n; i++) { const a = k * w + i, b = a + 1, c = a + w, e = c + 1; sheet.f.push(half + a, half + c, half + b, half + b, half + c, half + e, a, b, c, b, e, c); const g = k * n + i; sheet.g.push(g, g, g + 1000, g + 1000); }
  out.push(part(up(sheet), { c: (f) => (f.g < 1000 ? '#3b3836' : f.g % 7 === 3 ? '#85817d' : HOST_GREY), v: 0.05, top: 0.1, surf: 'cloth' }));
  out.push(part(up(hand(0.95, [1.1, 1.05, -0.5], [0, Math.PI / 2, 0])), { c: HOST_WHITE, v: 0.03, top: 0, surf: 'none' }), part(up(hand(0.95, [-1.1, 1.05, -0.5], [0, -Math.PI / 2, 0])), { c: HOST_WHITE, v: 0.03, top: 0, surf: 'none' }));
  if (!d) out.push(part(up(join(xf(block(0.7, 0.5, 0.6, { bev: 0.03 }), { p: [-0.35, 1.12, -1.2], r: [0, 0.2, 0] }), xf(block(0.6, 0.42, 0.6, { bev: 0.03 }), { p: [0.42, 1.08, -0.3], r: [0, -0.3, 0] }))), plank));
  return out;
}

/** What fell off: sacks, a burst crate, tins. */
export function spill(v: number, d: Detail): Prop {
  const r = mulberry32(v + 41), sacks: Poly[] = [], bits: Poly[] = [];
  for (let i = 0; i < (d ? 2 : 5); i++) { const a = i * 1.9 + r(), q = 0.3 + r() * 0.9; sacks.push(xf(warp(rock(r, 0.34, { detail: 1, cuts: 0, rough: 0.05 }), (x, y, z) => [x * 1.25, y * 0.62, z]), { p: [Math.sin(a) * q, 0.17, Math.cos(a) * q], r: [0, r() * 6, (r() - 0.5) * 0.3] })); }
  for (let i = 0; i < (d ? 1 : 6); i++) { const a = r() * 6, q = 0.4 + r(); bits.push(xf(block(0.5 + r() * 0.4, 0.04, 0.12), { p: [Math.sin(a) * q, 0.05, Math.cos(a) * q], r: [0, r() * 6, r() * 0.2] })); }
  return [part(join(...sacks), { ...sacking, c: (f) => (f.g % 5 ? '#8a7a5a' : '#75664a') }), part(join(...bits), plank)];
}

/** The front half of a boat, on her side, ribs in the air. */
export function boatRibs(v: number, d: Detail): Prop {
  const r = mulberry32(v + 19), ribs: Poly[] = [], boards: Poly[] = [], n = d ? 5 : 8;
  const side = (t: number): number => 1.35 * Math.sqrt(Math.max(0.04, 1 - (Math.max(0, t - 0.25) / 0.78) ** 2));
  for (let i = 0; i < n; i++) { const t = i / (n - 1), z = -2.7 + t * 5.4, w = side(t); for (const s of [-1, 1]) { const h = (s > 0 ? 1.65 : 0.95) * (0.75 + r() * 0.35); ribs.push(tube([[0, 0.02, z], [s * w * 0.72, 0.16, z], [s * w, 0.55 * h, z + 0.05], [s * w * 1.02, h, z + 0.12]], [0.075, 0.075, 0.06, 0.03], d ? 4 : 5)); } }
  for (let k = 0; k < (d ? 2 : 5); k++) for (const s of [-1, 1]) { if (r() < 0.25) continue; const y = 0.16 + k * 0.2, a = Math.floor(r() * 2), b = n - 1 - Math.floor(r() * 3); for (let i = a; i < b; i++) { const t = (i + 0.5) / (n - 1), z = -2.7 + t * 5.4, w = side(t) * (0.8 + k * 0.05), w0 = side(i / (n - 1)), w1 = side((i + 1) / (n - 1)); boards.push(xf(block(0.05, 0.17, (5.4 / (n - 1)) * 1.02), { p: [s * w, y + 0.04, z], r: [0, Math.atan2((w1 - w0) * s, 5.4 / (n - 1)), -s * 0.35] })); } }
  return [part(join(tube([[0, 0.06, -2.9], [0, 0.03, 1.8], [0, 0.5, 2.85], [0, 1.5, 3.2]], [0.12, 0.13, 0.12, 0.07], 6), ...ribs), { ...timber, c: '#4d4034' }), part(join(...boards), { ...plank, c: (f) => (f.g % 4 ? '#7a6a54' : '#5f5140') })];
}

/** Somebody under his own cloak, boots showing, a satchel by the hand. */
export function cloak(_v: number, d: Detail): Prop {
  const body = warp(rock(mulberry32(8), 1, { detail: d ? 1 : 2, cuts: 0, rough: 0.03 }), (x, y, z) => [x * 0.42 * (1 - 0.25 * Math.max(0, z)), Math.max(0, y) * (0.28 + 0.06 * Math.sin(z * 5)), z * 0.95]);
  const boot = (x: number, a: number): Poly => xf(join(block(0.14, 0.13, 0.34, { bev: 0.03 }), xf(block(0.13, 0.28, 0.14, { bev: 0.03 }), { p: [0, 0.1, 0.14] })), { p: [x, 0.09, -1.08], r: [0.3, a, 1.2] });
  const out: Prop = [part(xf(body, { p: [0, 0.02, 0] }), { ...rag('#6f6b69'), c: (f) => (f.g % 6 ? '#6f6b69' : '#5b5756') }), part(join(boot(-0.13, 0.2), boot(0.16, -0.3)), { c: '#3a2c23', v: 0.05, surf: 'cloth' }), part(hand(0.5, [0, 0.305, 0.05], [-Math.PI / 2, 0, 0.2]), { c: HOST_WHITE, surf: 'none', top: 0 })];
  out.push(part(xf(join(block(0.42, 0.3, 0.14, { bev: 0.03 }), xf(block(0.44, 0.17, 0.17, { bev: 0.02 }), { p: [0, 0.09, 0] })), { p: [0.72, 0.13, 0.55], r: [-1.15, 0.5, 0] }), { c: '#7a5733', v: 0.06, surf: 'cloth' }));
  if (!d) out.push(part(join(...[0, 1, 2, 3].map((i) => plankOf(0.22, 0.008, 0.3, [0.85 + i * 0.2, 0.02, 0.9 - i * 0.24], [0, i * 1.3, 0]))), { c: '#cfc4a4', v: 0.08, top: 0, surf: 'none' }), part(rope([[0.6, 0.2, 0.5], [0.4, 0.34, 0.35], [0.15, 0.36, 0.6]], 0.02), { c: '#5a4028' }));
  return out;
}

export function trapdoor(_v: number, d: Detail): Prop {
  const out: Prop = [part(join(plankOf(1.9, 0.14, 0.16, [0, 0.05, 0.85]), plankOf(1.9, 0.14, 0.16, [0, 0.05, -0.85]), plankOf(0.16, 0.14, 1.9, [0.9, 0.05, 0]), plankOf(0.16, 0.14, 1.9, [-0.9, 0.05, 0])), { ...timber, c: '#2f2723' }), part(join(...Array.from({ length: d ? 3 : 6 }, (_, i) => plankOf(1.66 / (d ? 3 : 6) - 0.02, 0.07, 1.62, [-0.7 + i * (1.4 / (d ? 2 : 5)), 0.1, 0]))), plank)];
  if (!d) out.push(part(join(plankOf(1.6, 0.05, 0.12, [0, 0.15, 0.5]), plankOf(1.6, 0.05, 0.12, [0, 0.15, -0.5]), xf(tube(Array.from({ length: 9 }, (_, i): V3 => [Math.sin((i / 8) * TAU) * 0.12, 0, Math.cos((i / 8) * TAU) * 0.12]), Array.from({ length: 9 }, () => 0.022), 4), { p: [0, 0.2, 0.3] })), iron));
  return out;
}

export function strongbox(v: number, d: Detail): Prop {
  const w = 0.9, out: Prop = [part(join(block(w, 0.42, 0.58, { y0: 0.02, bev: 0.02 }), xf(loft([{ y: -w / 2, rx: 0.2, rz: 0.29 }, { y: w / 2, rx: 0.2, rz: 0.29 }], { n: d ? 7 : 12 }), { r: [0, 0, Math.PI / 2], p: [0, 0.44, 0] })), { ...plank, c: v % 2 ? '#6b4d2f' : '#58432f' })];
  out.push(part(join(...[-0.36, 0, 0.36].map((x) => join(plankOf(0.07, 0.44, 0.62, [x, 0.23, 0]), xf(loft([{ y: -0.035, rx: 0.215, rz: 0.305 }, { y: 0.035, rx: 0.215, rz: 0.305 }], { n: 10 }), { r: [0, 0, Math.PI / 2], p: [x, 0.44, 0] }))), plankOf(0.16, 0.2, 0.05, [0, 0.4, 0.32])), iron));
  if (!d) out.push(part(join(plankOf(0.035, 0.07, 0.02, [0, 0.38, 0.352])), { c: '#15110f', surf: 'none' }), part(xf(rock(mulberry32(v + 2), 0.5, { detail: 1, cuts: 4 }), { s: [1.4, 0.18, 1], p: [0.05, 0, 0.05] }), { c: '#5b4a36', v: 0.1, surf: 'mud' }));
  return out;
}

/** Turned earth, a forked stick in it, and a rag on the stick. */
export function dugout(v: number, d: Detail): Prop {
  const r = mulberry32(v + 9), clods: Poly[] = [];
  for (let i = 0; i < (d ? 3 : 8); i++) { const a = i * 0.8, q = 0.35 + r() * 0.5; clods.push(xf(rock(r, 0.16 + r() * 0.14, { detail: 0, cuts: 3 }), { p: [Math.sin(a) * q, 0.05, Math.cos(a) * q], s: [1, 0.6, 1] })); }
  return [
    part(join(xf(rock(r, 0.8, { detail: 1, cuts: 2, rough: 0.08 }), { s: [1.1, 0.16, 0.9] }), ...clods), { c: (f) => (f.g % 3 ? '#5a4630' : '#48371f'), v: 0.12, top: 0.1, surf: 'mud' }),
    part(join(tube([[0, -0.2, -0.3], [0.03, 1.0, -0.32], [-0.28, 1.75, -0.36]], [0.055, 0.045, 0.02], 5), tube([[0.03, 1.0, -0.32], [0.34, 1.68, -0.28]], [0.04, 0.015], 5)), { ...timber, surf: 'bark' }),
    part(xf(cloth({ w0: 0.3, w1: 0.2, len: 0.62, cols: 2, rows: 4, thick: 0.015, hem: (u) => 0.15 * u }), { p: [0.27, 1.55, -0.29], r: [0, 0.4, 0] }), rag(PENNANTS[v % 4]!, 1.55, 0.3)),
  ];
}

/** A box, a stool and a cup, where somebody sat and looked. */
export function lookout(v: number, d: Detail): Prop {
  const out: Prop = [part(join(block(0.62, 0.4, 0.42, { y0: 0, bev: 0.02 }), plankOf(0.68, 0.06, 0.48, [0, 0.43, 0])), plank), part(join(...[-0.22, 0.22].map((x) => plankOf(0.05, 0.46, 0.46, [x, 0.22, 0]))), iron)];
  if (!d) out.push(part(join(xf(loft([{ y: 0.32, r: 0.2 }, { y: 0.38, r: 0.2 }], { n: 9 }), { p: [-0.75, 0, 0.35] }), ...[0, 2.1, 4.2].map((a) => tube([[-0.75 + Math.sin(a) * 0.2, 0, 0.35 + Math.cos(a) * 0.2], [-0.75 + Math.sin(a) * 0.1, 0.34, 0.35 + Math.cos(a) * 0.1]], [0.025, 0.025], 4))), timber), part(xf(loft([{ y: 0, r: 0.05 }, { y: 0.1, r: 0.055 }], { n: 8 }), { p: [0.15, 0.46, 0.05] }), { c: v % 2 ? '#8a8f92' : '#a58a4a', surf: 'metal', top: 0.3 }));
  return out;
}

/** Logs, a chest, a mooring post. The logs lie at y = 0: the water. */
export function raft(v: number, d: Detail): Prop {
  const r = mulberry32(v + 23), n = 6, beam = (x: number): Poly => xf(loft([{ y: -1.6 - r() * 0.2, r: 0.17 }, { y: 1.6 + r() * 0.2, r: 0.16 }], { n: d ? 6 : 9 }), { r: [Math.PI / 2, 0, 0], p: [x, 0, 0] });
  const out: Prop = [part(join(...Array.from({ length: n }, (_, i) => beam(-0.85 + i * 0.34))), { ...timber, surf: 'bark' }), part(join(plankOf(2.1, 0.08, 0.14, [0, 0.19, 1]), plankOf(2.1, 0.08, 0.14, [0, 0.19, -1])), plank)];
  out.push(...strongbox(v, d).slice(0, 2).map((q) => part(xf(q.poly, { p: [0.1, 0.2, -0.2], r: [0, 0.25, 0] }), q.paint)));
  out.push(part(xf(pole(3.4, 0.07, 0.05), { p: [-1.35, -0.8, 1.3] }), timber), part(rope([[-1.3, 1.2, 1.35], [-1.0, 0.5, 1.2], [-0.8, 0.22, 1.0]], 0.025), { c: '#8a7750' }), part(flag(0.4, 0.95, [-1.25, 2.4, 1.35], 0.4), { ...rag(PENNANTS[v % 4]!), sway: (x) => Math.max(0, x + 1.2) * 0.3 }));
  return out;
}

/** Ribs one can walk between and half a skull. */
export function greatBones(v: number, d: Detail): Prop {
  const r = mulberry32(v + 61), n = d ? 4 : 7, ribs: Poly[] = [], spine: Poly[] = [];
  for (let i = 0; i < n; i++) { const t = i / (n - 1), z = -2.8 + t * 4.4, w = 1.15 + Math.sin(t * Math.PI) * 0.95, h = 1.3 + Math.sin(t * Math.PI) * 1.5; for (const s of [-1, 1]) if (r() > 0.14) ribs.push(tube([[s * 0.12, 0.28, z], [s * w * 0.8, 0.2 + h * 0.35, z - 0.1], [s * w, h * 0.75, z - 0.2], [s * w * 0.62, h * (0.95 + r() * 0.1), z - 0.32]], [0.12, 0.11, 0.09, 0.03], d ? 5 : 7)); spine.push(xf(rock(r, 0.24, { detail: 1, cuts: 4 }), { p: [0, 0.2, z] })); }
  const skull = join(xf(rock(r, 0.72, { detail: 1, cuts: 5, rough: 0.05 }), { s: [0.95, 0.8, 1.15], p: [0, 0.55, 2.75] }), xf(loft([{ y: 0, rx: 0.5, rz: 0.34 }, { y: 1.2, rx: 0.26, rz: 0.16 }], { n: 8 }), { r: [Math.PI / 2 + 0.12, 0, 0], p: [0, 0.42, 3.1] }), ...[-1, 1].map((s) => tube([[s * 0.4, 0.85, 2.6], [s * 0.95, 1.25, 2.4], [s * 1.15, 1.95, 2.75]], [0.14, 0.1, 0.02], 6)));
  const out: Prop = [part(join(...ribs, ...spine), bony), part(skull, bony)];
  if (!d) out.push(part(join(...[-1, 1].map((s) => xf(rock(mulberry32(3), 0.17, { detail: 1, cuts: 0 }), { p: [s * 0.36, 0.72, 3.28] }))), { c: '#1e1916', surf: 'none' }));
  return out;
}

/** Straw and wire, and a peg. */
export function snare(_v: number, d: Detail): Prop {
  const ring = tube(Array.from({ length: 13 }, (_, i): V3 => [Math.sin((i / 12) * TAU) * 0.3, 0.36 + Math.cos((i / 12) * TAU) * 0.3, 0]), Array.from({ length: 13 }, () => 0.014), 4);
  const out: Prop = [part(join(tube([[0.5, -0.1, -0.1], [0.55, 1.3, -0.2], [0.25, 1.9, -0.1], [0.02, 1.75, 0]], [0.06, 0.045, 0.03, 0.015], 5), xf(block(0.08, 0.5, 0.08, { y0: -0.1, tx: 0.4 }), { p: [-0.5, 0, 0.1], r: [0, 0, 0.2] })), { ...timber, surf: 'bark' }), part(join(ring, rope([[0.02, 1.75, 0], [0, 0.66, 0]], 0.012)), { c: '#a7a39a', surf: 'metal' })];
  if (!d) out.push(part(join(xf(rock(mulberry32(4), 0.2, { detail: 1, cuts: 0 }), { s: [0.8, 0.8, 1.3], p: [0, 0.18, 0.18] }), xf(rock(mulberry32(5), 0.12, { detail: 1, cuts: 0 }), { p: [0, 0.32, 0.42] }), ...[-1, 1].map((s) => xf(block(0.05, 0.24, 0.03, { y0: 0, bev: 0.01 }), { p: [s * 0.05, 0.4, 0.36], r: [-0.4, 0, s * 0.15] }))), { c: '#7d6a4e', v: 0.08, surf: 'cloth' }));
  return out;
}

/** Four legs and an opinion. */
export function goat(v: number, d: Detail): Prop {
  const c = ['#cfc4ae', '#6a5646', '#a99a86'][v % 3]!, body = xf(warp(loft([{ y: -0.52, r: 0.16 }, { y: -0.3, r: 0.29 }, { y: 0.2, r: 0.3 }, { y: 0.5, r: 0.17 }], { n: d ? 7 : 11 }), (x, y, z) => [x * 0.86, y, z - 0.04 * Math.cos(y * 3)]), { r: [Math.PI / 2, 0, 0], p: [0, 0.78, 0] });
  const leg = (x: number, z: number): Poly => tube([[x, 0.68, z], [x * 1.05, 0.36, z + 0.03], [x, 0.02, z]], [0.085, 0.05, 0.045], 6);
  const head = xf(loft([{ y: 0, r: 0.13 }, { y: 0.2, r: 0.12 }, { y: 0.42, r: 0.065 }], { n: 8 }), { r: [Math.PI / 2 + 0.35, 0, 0], p: [0, 1.28, 0.62] });
  const out: Prop = [part(join(body, ...[-0.17, 0.17].flatMap((x) => [leg(x, 0.36), leg(x, -0.38)]), tube([[0, 0.88, 0.4], [0, 1.12, 0.58], [0, 1.28, 0.68]], [0.19, 0.13, 0.12], 7), head, tube([[0, 0.95, -0.5], [0, 1.08, -0.66]], [0.05, 0.02], 5)), { c: (f) => (f.y < 0.12 ? '#2c2520' : f.g % 6 ? c : '#8f8271'), v: 0.06, top: 0.14, surf: 'cloth' })];
  out.push(part(join(...[-1, 1].map((s) => tube([[s * 0.06, 1.36, 0.6], [s * 0.1, 1.56, 0.5], [s * 0.15, 1.6, 0.3]], [0.035, 0.025, 0.008], 5))), { c: '#4b4238', surf: 'bone' }));
  if (!d) out.push(part(join(xf(loft([{ y: 0, r: 0.045 }, { y: -0.2, r: 0.008 }], { n: 5 }), { p: [0, 1.06, 1.0] }), ...[-1, 1].map((s) => plankOf(0.15, 0.02, 0.07, [s * 0.18, 1.32, 0.62], [0, 0, -s * 0.4]))), { c: '#b8ab95', surf: 'cloth' }), part(rope([[0, 0.95, 0.55], [0.5, 0.5, 0.9], [1.0, 0.72, 1.0]], 0.018), { c: '#8a7750' }));
  return out;
}
