import { mulberry32 } from '@frontier/shared';
import { blade, block, dome, join, loft, rock, tube, warp, xf, type Paint, type Poly, type V3 } from '../../../materials/geo/index.ts';
import { brass, cask, iron, plank, stone, timber, type Detail } from '../carpentry.ts';
import { hedgerow, planted } from '../greens.ts';
import { PAL } from '../palette.ts';
import { part, type Prop } from '../prop.ts';

/** What stands about in a town: things to train on, to read, to load, to sit on and to see by. */
const TAU = Math.PI * 2;
export const straw: Paint = { c: '#8a7446', v: 0.1, top: 0.14, surf: 'thatch' };
export const sacking: Paint = { c: '#7d6e52', v: 0.06, top: 0.14, surf: 'cloth' };
export const steel: Paint = { c: PAL.steel, v: 0.06, top: 0.24, surf: 'metal' };
export const bony: Paint = { c: PAL.bone, v: 0.08, top: 0.2, surf: 'bone' };

/** Spoked wheel about the x axis. The rim is a hoop with a real hole in it. */
export function wheel(r: number, w: number): Poly {
  const n = 16, p: number[] = [], f: number[] = [], g: number[] = [], q = r * 0.83;
  for (let i = 0; i < n; i++) { const a = (i / n) * TAU, s = Math.sin(a), c = Math.cos(a); p.push(-w / 2, s * r, c * r, w / 2, s * r, c * r, w / 2, s * q, c * q, -w / 2, s * q, c * q); }
  for (let i = 0; i < n; i++) for (let k = 0; k < 4; k++) { const a = i * 4 + k, b = i * 4 + ((k + 1) % 4), c = ((i + 1) % n) * 4 + ((k + 1) % 4), e = ((i + 1) % n) * 4 + k; f.push(a, c, b, a, e, c); g.push(i * 4 + k, i * 4 + k); }
  return join({ p, f, g }, ...[0, 1, 2, 3].map((i) => xf(block(0.055, r * 1.8, 0.09), { r: [(i * Math.PI) / 4, 0, 0] })), xf(loft([{ y: -w, r: 0.1 }, { y: w, r: 0.1 }], { n: 8 }), { r: [0, 0, Math.PI / 2] }));
}

export function trainingDummy(_v: number, d: Detail): Prop {
  const n = d ? 6 : 11, m = d ? 7 : 14, out: Prop = [
    part(join(xf(block(0.16, 1.9, 0.16, { y0: 0 }), { r: [0.03, 0, -0.03] }), xf(loft([{ y: -0.72, r: 0.055 }, { y: 0.72, r: 0.05 }], { n: 6 }), { r: [0, 0, Math.PI / 2 + 0.05], p: [0, 1.4, 0] }), block(0.76, 0.12, 0.16, { y0: 0 }), block(0.16, 0.12, 0.76, { y0: 0 })), timber),
    part(join(loft([{ y: 0.72, r: 0.17 }, { y: 0.95, rx: 0.3, rz: 0.24 }, { y: 1.35, rx: 0.33, rz: 0.25 }, { y: 1.56, r: 0.14 }], { n }), xf(rock(mulberry32(3), 0.18, { detail: 1, cuts: 0, rough: 0.05 }), { p: [0.01, 1.76, 0.02] })), { ...sacking, c: (f) => (f.y > 1.6 ? '#8c7c5c' : '#716349') }),
    part(xf(dome(Array.from({ length: m }, (_, i) => { const a = (-i / m) * TAU; return [Math.sin(a) * 0.36, Math.cos(a) * 0.36] as const; }), [{ s: 1, z: 0 }, { s: 0.92, z: 0.05 }, { s: 0.25, z: 0.1 }], 0.03), { p: [-0.62, 1.32, 0.12], r: [0, -0.2, 0] }), { c: (f) => (f.g < m ? PAL.steelDark : PAL.crimson), v: 0.06, surf: 'timber' }),
  ];
  // Two winters of cuts: straw comes out of every one.
  if (!d) out.push(part(join(...[[0.18, 1.0, 0.2, 0.5], [-0.12, 1.28, 0.22, -0.3], [0.62, 1.36, 0.03, 1.2], [-0.05, 0.72, 0.02, 3.0], [0.1, 1.72, 0.14, 0.8]].flatMap(([x, y, z, a]) => [0, 1, 2].map((i) => tube([[x!, y!, z!], [x! + Math.sin(a! + i * 0.6) * 0.14, y! - 0.06 + i * 0.05, z! + 0.09]], [0.03, 0.004], 3)))), straw));
  return out;
}

const SHOTS = [[0.1, 1.24], [-0.16, 1.06], [0.31, 1.0], [-0.3, 1.42]] as const;
export function archeryButt(_v: number, d: Detail): Prop {
  const n = d ? 9 : 18, tip = Math.PI / 2 - 0.16;
  const ring = (r: number, z: number, c: string): Prop[number] => part(xf(loft([{ y: 0, r }, { y: 0.03, r: r * 0.985 }], { n, capBot: false }), { r: [tip, 0, 0], p: [0, 1.12, 0.16 + z] }), { c, v: 0.04, surf: 'cloth' });
  const out: Prop = [
    part(xf(loft([{ y: -0.16, r: 0.62 }, { y: -0.05, r: 0.68 }, { y: 0.12, r: 0.66 }], { n }), { r: [tip, 0, 0], p: [0, 1.12, 0.04] }), straw), ring(0.58, 0.0, '#8f8873'), ring(0.4, 0.025, '#5f2d2c'), ring(0.2, 0.05, '#a98c4c'),
    part(join(...[-1, 1].map((s) => tube([[s * 0.52, 0, 0.32], [s * 0.2, 1.75, -0.12]], [0.055, 0.045], 5)), tube([[0, 0, -0.5], [0, 1.75, -0.14]], [0.055, 0.045], 5), xf(block(0.95, 0.09, 0.1), { p: [0, 0.48, 0.24] })), timber),
  ];
  if (d) return out;
  out.push(part(join(...SHOTS.map(([x, y], i) => tube([[x, y, 0.2], [x + 0.03 * i, y + 0.12, 0.88]], [0.012, 0.012], 3))), { c: '#5c4a38' }));
  out.push(part(join(...SHOTS.flatMap(([x, y], i) => [xf(block(0.09, 0.012, 0.16), { p: [x + 0.03 * i, y + 0.11, 0.82] }), xf(block(0.012, 0.09, 0.16), { p: [x + 0.03 * i, y + 0.11, 0.82] })])), { c: PAL.crimson, surf: 'none' }));
  return out;
}

export const sword = (l: number): Poly => blade([{ y: 0.18, l: 0.045, r: 0.045, t: 0.012 }, { y: l * 0.86, l: 0.036, r: 0.036, t: 0.01 }, { y: l, l: 0.003, r: 0.003, t: 0.002 }]);

export function weaponRack(_v: number, d: Detail): Prop {
  const out: Prop = [part(join(...[-1, 1].flatMap((s) => [xf(block(0.12, 1.55, 0.12, { y0: 0 }), { p: [s * 1.0, 0, 0.12], r: [-0.12, 0, 0] }), xf(block(0.1, 0.12, 0.72, { y0: 0 }), { p: [s * 1.0, 0, 0] })]), ...[0.5, 1.28].map((y) => xf(block(2.2, 0.1, 0.12), { p: [0, y, 0.12 - y * 0.12], r: [0, 0, 0.01] }))), timber)];
  const pole = (x: number, h: number, tilt: number): Poly => xf(loft([{ y: 0.04, r: 0.026 }, { y: h, r: 0.022 }], { n: 5 }), { p: [x, 0, 0.26], r: [-0.13, 0, tilt] });
  out.push(part(join(pole(-0.78, 2.15, 0.03), pole(-0.52, 2.05, -0.02), pole(0.62, 1.35, 0.02), pole(0.84, 1.5, -0.03)), { c: '#4a3b2d', v: 0.06, surf: 'timber' }));
  const at = (p: Poly, x: number, y: number, tilt: number, flip = false): Poly => xf(p, { r: [-0.13, 0, tilt + (flip ? Math.PI : 0)], p: [x, y, 0.28 - y * 0.13] });
  out.push(part(join(at(sword(0.42), -0.84, 2.0, 0.03), at(sword(0.36), -0.48, 1.9, -0.02), at(sword(1.15), -0.2, 1.62, 0.02, true), at(sword(1.05), 0.06, 1.55, -0.03, true), at(sword(1.2), 0.33, 1.64, 0.04, true), xf(block(0.34, 0.3, 0.05, { tx: 0.6 }), { p: [0.7, 1.28, 0.1], r: [0, 0, -1.4] }), xf(block(0.36, 0.2, 0.18, { bev: 0.03 }), { p: [0.86, 1.5, 0.07] })), steel));
  if (!d) out.push(part(join(...[-0.2, 0.06, 0.33].map((x) => at(join(block(0.24, 0.045, 0.06), xf(block(0.045, 0.24, 0.045), { p: [0, 0.13, 0] })), x, 1.5, 0))), brass));
  return out;
}

export function noticeBoard(_v: number, d: Detail): Prop {
  const out: Prop = [part(join(...[-1, 1].map((s) => xf(block(0.17, 2.5, 0.17, { y0: -0.2 }), { p: [s * 1.02, 0, 0], r: [0, 0, s * 0.015] })), xf(block(2.0, 0.1, 0.14), { p: [0, 0.82, 0] })), timber), part(xf(block(1.9, 1.15, 0.09, { y0: 0 }), { p: [0, 0.87, 0] }), plank)];
  for (const s of [-1, 1]) out.push(part(xf(block(2.5, 0.08, 0.5), { p: [0, 2.32, s * 0.2], r: [s * 0.55, 0, 0.012] }), { c: '#4a4036', v: 0.08, surf: 'slate' }));
  // Bounties, names of the missing, one old proclamation that nobody dares take down.
  const r = mulberry32(11), sheets: Poly[] = [];
  for (let i = 0; i < (d ? 4 : 11); i++) { const w = 0.24 + r() * 0.12, h = 0.3 + r() * 0.16, curl = 0.02 + r() * 0.03; sheets.push(xf(warp(block(w, h, 0.012), (x, y, z) => [x, y, z + (y < 0 ? curl : 0)]), { p: [-0.78 + (i % 6) * 0.31 + (r() - 0.5) * 0.08, i < 6 ? 1.7 : 1.24, 0.06 + (i % 2) * 0.008], r: [0, 0, (r() - 0.5) * 0.24] })); }
  out.push(part(join(...sheets), { c: '#a0957a', v: 0.12, top: 0, surf: 'none' }));
  if (!d) out.push(part(xf(rock(r, 0.055, { detail: 1, cuts: 0 }), { p: [0.1, 1.78, 0.1] }), { c: '#6d1f24', surf: 'none' }));
  return out;
}

/** Iron and oak, bent by carts. Lit, whatever the hour. */
export function lampPost(_v: number, d: Detail): Prop {
  const h = 2.95, n = d ? 5 : 8;
  return [
    part(join(block(0.44, 0.35, 0.44, { y0: -0.2, tx: 0.8, tz: 0.8 }), tube([[0, 0, 0], [0.02, 1.4, 0], [0, h - 0.35, 0]], [0.09, 0.07, 0.055], n)), timber),
    part(join(...[0, 1, 2, 3].map((i) => { const a = i * 1.571 + 0.785; return tube([[Math.sin(a) * 0.05, h - 0.42, Math.cos(a) * 0.05], [Math.sin(a) * 0.17, h - 0.26, Math.cos(a) * 0.17], [Math.sin(a) * 0.17, h + 0.22, Math.cos(a) * 0.17]], [0.022, 0.022, 0.02], 4); }), loft([{ y: h - 0.3, r: 0.2 }, { y: h - 0.24, r: 0.2 }], { n }), loft([{ y: h + 0.2, r: 0.28 }, { y: h + 0.26, r: 0.26 }, { y: h + 0.5, r: 0.05 }, { y: h + 0.62, r: 0.015 }], { n })), iron),
    part(loft([{ y: h - 0.24, r: 0.13 }, { y: h + 0.2, r: 0.15 }], { n }), { c: '#ffb457', glow: 1, v: 0.02, surf: 'none' }),
  ];
}

export function signpost(v: number, d: Detail): Prop {
  const r = mulberry32(v + 4), arms = [0.3, 2.2, -1.9].slice(0, v === 1 ? 2 : 3);
  // A plank with a point at its far end.
  const arrow: Poly = xf(dome([[-0.52, -0.13], [0.42, -0.13], [0.6, 0], [0.42, 0.13], [-0.52, 0.13]], [{ s: 1, z: -0.028 }, { s: 1, z: 0.028 }], 0), {});
  const board = (a: number, y: number): Poly => xf(arrow, { p: [Math.cos(a) * 0.55, y, -Math.sin(a) * 0.55], r: [0, a, (r() - 0.5) * 0.18] });
  const out: Prop = [part(tube([[0, -0.3, 0], [0.03, 1.2, 0.01], [-0.02, 2.6, 0]], [0.1, 0.085, 0.06], d ? 5 : 8), timber), part(join(...arms.map((a, i) => board(a + (r() - 0.5) * 0.3, 2.3 - i * 0.36))), plank)];
  // Somebody has hung up what they found on the road.
  if (!d && v !== 1) out.push(part(xf(rock(r, 0.13, { detail: 1, cuts: 2, rough: 0.05, squash: [0.85, 1, 1.05] }), { p: [-0.02, 2.72, 0.02] }), bony));
  if (!d) out.push(part(join(...[0, 1, 2, 3].map((i) => { const a = i * 1.7; return xf(rock(r, 0.2, { detail: 1, cuts: 3 }), { p: [Math.sin(a) * 0.24, 0.02, Math.cos(a) * 0.24] }); })), { ...stone(0.3), surf: 'stone' }));
  return out;
}

/** Two-wheeled cart, shafts to the front, resting on them. */
export function cart(v: number, d: Detail): Prop {
  const tip = 0.09, out: Prop = [], bed = join(xf(block(1.3, 0.1, 2.3), { p: [0, 0.82, -0.55] }), ...[-1, 1].map((s) => xf(block(0.08, 0.46, 2.3), { p: [s * 0.66, 1.06, -0.55], r: [0, 0, -s * 0.1] })), xf(block(1.3, 0.42, 0.08), { p: [0, 1.04, -1.7], r: [-0.1, 0, 0] }), xf(block(1.3, 0.3, 0.08), { p: [0, 1.0, 0.58] }));
  out.push(part(xf(bed, { r: [tip, 0, 0] }), plank), part(xf(join(...[-1, 1].map((s) => tube([[s * 0.5, 0.78, 0.5], [s * 0.46, 0.62, 1.3], [s * 0.4, 0.5, 1.9]], [0.055, 0.05, 0.04], 5)), xf(block(1.7, 0.12, 0.12), { p: [0, 0.68, -0.6] })), { r: [tip * 0.4, 0, 0] }), timber));
  const round = d ? xf(loft([{ y: -0.05, r: 0.66 }, { y: 0.05, r: 0.66 }], { n: 9 }), { r: [0, 0, Math.PI / 2] }) : wheel(0.68, 0.11);
  out.push(part(join(...[-1, 1].map((s) => xf(round, { p: [s * 0.88, 0.68, -0.6], r: [0, 0, s * 0.04] }))), timber));
  const r = mulberry32(v + 60);
  if (v === 0) out.push(part(xf(warp(rock(r, 1, { detail: d ? 1 : 2, cuts: 0, rough: 0.12 }), (x, y, z) => [x * 0.68, Math.max(-0.1, y) * 0.62, z * 1.15]), { p: [0, 0.98, -0.6] }), straw));
  else out.push(part(join(...[0, 1, 2, 3, 4].slice(0, d ? 3 : 5).map((i) => xf(rock(r, 0.33, { detail: 1, cuts: 0, rough: 0.05, squash: [1, 0.8, 1.2] }), { p: [i % 2 ? 0.28 : -0.28, 1.1 + (i > 3 ? 0.35 : 0), -1.3 + Math.floor(i / 2) * 0.62], r: [0, i, 0] }))), sacking));
  return out;
}

export function barrels(v: number, d: Detail): Prop {
  const { wood, hoops } = cask(0.96, 0.3, 0.385, d);
  const spots: readonly { p: V3; r: V3 }[] = v === 0 ? [{ p: [-0.36, 0, -0.18], r: [0, 0, 0] }, { p: [0.42, 0, -0.26], r: [0, 1, 0] }, { p: [-0.1, 0.38, 0.02], r: [Math.PI / 2, 0.5, 0] }] : [{ p: [-0.38, 0, 0.14], r: [0, 0, 0] }, { p: [0.4, 0, 0.18], r: [0, 1, 0.02] }, { p: [0.05, 0, -0.5], r: [0, 2, 0] }, { p: [0.02, 0.95, -0.1], r: [0, 0.4, 0.03] }];
  const all = (q: Poly) => join(...spots.map((s) => xf(q, s))), out: Prop = [part(all(wood), plank)];
  if (!d) out.push(part(all(hoops), iron));
  return out;
}

export function crates(v: number, d: Detail): Prop {
  const r = mulberry32(v + 21), boxes: Poly[] = [], frames: Poly[] = [], box = (p: V3, k: number, yaw: number) => {
    boxes.push(xf(block(0.78 * k, 0.72 * k, 0.78 * k, { y0: 0 }), { p, r: [0, yaw, 0] }));
    if (!d) frames.push(xf(join(...[-1, 1].flatMap((x) => [-1, 1].map((z) => xf(block(0.1 * k, 0.76 * k, 0.1 * k, { y0: -0.02 }), { p: [x * 0.36 * k, 0, z * 0.36 * k] }))), ...[0.04, 0.62].map((y) => block(0.84 * k, 0.1 * k, 0.84 * k, { y0: y * k }))), { p, r: [0, yaw, 0] }));
  };
  // They have stood there long enough to have sunk in a little.
  box([-0.36, -0.05, -0.18], 1, 0.12); box([0.48, -0.05, 0.1], 0.86, -0.25); box([-0.28, 0.76, -0.14], 0.8, 0.5);
  const out: Prop = [part(join(...boxes), plank)];
  if (!d) out.push(part(join(...frames), timber));
  out.push(part(join(xf(rock(r, 0.3, { detail: 1, cuts: 0, rough: 0.05, squash: [1, 1.1, 0.9] }), { p: [-0.2, 0.27, 0.55] }), xf(rock(r, 0.24, { detail: 1, cuts: 0, rough: 0.05, squash: [1.1, 0.8, 0.9] }), { p: [0.45, 0.8, 0.12] })), sacking));
  return out;
}

/** A kerb of field stones round herbs that have to last the winter. */
export function flowerBed(v: number, d: Detail): Prop {
  const r = mulberry32(v + 31), out: Prop = [part(loft([{ y: -0.1, r: 1.12 }, { y: 0.16, r: 1.05 }], { n: 12 }), { c: '#3b2f26', v: 0.05, surf: 'earth' })], kerb: Poly[] = [], green: Poly[] = [], heads: Poly[] = [], m = d ? 7 : 14;
  for (let i = 0; i < m; i++) { const a = (i / m) * TAU; kerb.push(xf(rock(r, d ? 0.3 : 0.19, { detail: 0, cuts: 2, squash: [1.2, 0.8, 0.8] }), { p: [Math.sin(a) * 1.1, 0.1, Math.cos(a) * 1.1], r: [0, a, 0] })); }
  if (!d) {
    const spots = Array.from({ length: 22 }, (_, i): V3 => { const a = i * 2.39996, q = 0.92 * Math.sqrt((i + 0.6) / 22); return [Math.sin(a) * q, 0.1 + 0.1 * (1 - q), Math.cos(a) * q]; });
    return [part(loft([{ y: -0.1, r: 1.12 }, { y: 0.12, r: 1.04 }, { y: 0.19, r: 0.6 }, { y: 0.21, r: 0.1 }], { n: 12 }), out[0]!.paint), part(join(...kerb), { ...stone(0.4), surf: 'stone' }), ...planted(r, spots, (['heather', 'wildflower', 'spire'] as const)[v % 3]!, 0.52, ['#35442a', '#4c6034', '#64753f'], ['#8d86a8', '#a9a08a', '#93433c'][v % 3]!)];
  }
  for (let i = 0; i < 5; i++) { const a = r() * TAU, q = Math.sqrt(r()) * 0.9, h = 0.2 + r() * 0.3, x = Math.sin(a) * q, z = Math.cos(a) * q; green.push(xf(loft([{ y: 0, r: 0.2 }, { y: h * 0.7, r: 0.3 }, { y: h, r: 0.01 }], { n: 5 }), { p: [x, 0.12, z], r: [(r() - 0.5) * 0.4, 0, (r() - 0.5) * 0.4] })); if (r() < 0.6) heads.push(xf(rock(r, 0.055, { detail: 0, cuts: 0 }), { p: [x, 0.16 + h, z] })); }
  const sway = (_x: number, y: number) => Math.max(0, y - 0.15) * 0.25;
  out.push(part(join(...kerb), { ...stone(0.4), surf: 'stone' }), part(join(...green), { c: (f) => (f.ny > 0.1 ? '#5a5f3e' : '#414c33'), v: 0.12, sway, surf: 'leaf' }));
  if (heads.length) out.push(part(join(...heads), { c: ['#8d86a8', '#a39a86', '#7e3b36'][v % 3]!, v: 0.08, sway, surf: 'none' }));
  return out;
}

export function hedge(v: number, d: Detail): Prop {
  const r = mulberry32(v + 51), out: Poly[] = [], n = 4;
  if (!d) return hedgerow(r, 1.55, 1.02, 0.46, ['#36462a', '#536838', '#708148']);
  for (let i = 0; i < n; i++) out.push(xf(rock(r, 0.52, { detail: 0, cuts: 0, rough: 0.24, squash: [1.25, 0.96 + r() * 0.16, 0.88] }), { p: [-1.2 + (i * 2.4) / (n - 1), 0.5 + r() * 0.06, (r() - 0.5) * 0.08], r: [0, r() * 6, 0] }));
  return [part(join(...out), { c: (f) => (f.ny > 0.4 ? '#728249' : f.ny > -0.2 ? '#54683a' : '#38472a'), v: 0.14, top: 0.1, sway: (_x, y) => Math.max(0, y - 0.3) * 0.03, surf: 'leaf' })];
}
