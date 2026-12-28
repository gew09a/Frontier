import { block, join, loft, rock, tube, warp, xf, type Paint, type Poly, type V3 } from '../../../materials/geo/index.ts';
import { skin, type Detail } from '../../kit/carpentry.ts';
import { archStones, pointed, visage, wall } from '../../kit/places/masonry.ts';
import { part, type Prop } from '../../kit/prop.ts';
import { dice, living, TAU, type Piece } from './common.ts';

/** What was carved here: Orla in her lake, the beds of the Quiet Rows and what holds the rock up over them, the screen before the choir. */
const carved: Paint = { c: (f) => (f.y < 5.4 ? '#5d6553' : f.g % 11 === 0 ? '#a8a08c' : '#bab29d'), v: 0.03, top: 0.2, fade: [3, 11, 0.62], surf: 'plaster' };
const dry: Paint = { c: '#d9d2c0', v: 0.02, top: 0.12, surf: 'plaster' };
const wrap: Paint = { c: (f) => (f.g % 7 === 0 ? '#8f8b7b' : '#a39e8c'), v: 0.05, top: 0.16, surf: 'cloth' }, lead: Paint = { c: '#7d8588', v: 0.05, top: 0.22, surf: 'metal' };
const hewn: Paint = { c: (f) => (f.g % 5 === 0 ? '#6c6a5f' : f.g % 3 ? '#5f5e55' : '#54544c'), v: 0.08, top: 0.18, fade: [-0.2, 2, 0.7], surf: 'stone' };
const oak: Paint = { c: (f) => (f.g % 6 === 0 ? '#5a4936' : f.g % 4 === 0 ? '#3f3428' : '#4a3c2d'), v: 0.07, top: 0.16, surf: 'timber' }, gilt: Paint = { c: (f) => (f.g % 3 ? '#8a7138' : '#6d5a34'), v: 0.09, top: 0.3, surf: 'metal' };
const wax: Paint = { c: '#cfc4a2', v: 0.04, top: 0.1, surf: 'plaster' }, flame: Paint = { c: '#ffd58c', glow: 1, v: 0, top: 0, surf: 'none' };

/**
 * Saint Orla, sixteen metres of her, walking, with a drowned man over her arms. One great cloak from her brow to the bed of the lake; inside it
 * the gown, a face that looks at him and at nobody else, and two small shoes.
 */
function orla(_v: number, d: Detail): Prop {
  const n = d ? 14 : 60, cloak = (a: number, y: number): number => (d ? 1 : 1 + (0.085 * Math.sin(a * 9 + 0.22 * y) + 0.05 * Math.sin(a * 17 - 0.3 * y + 1)) * Math.min(1, Math.max(0.16, (13.4 - y) / 5)));
  const fold = (p: Poly, k: (a: number, y: number) => number, z0: number): Poly => warp(p, (x, y, z) => { const a = Math.atan2(x, z - z0), s = k(a, y); return [x * s, y, z0 + (z - z0) * s]; });
  const mantle = fold(loft([{ y: -0.6, rx: 3.7, rz: 3.7, z: -1.1 }, { y: 1.4, rx: 3.3, rz: 3.1, z: -0.8 }, { y: 4.5, rx: 2.85, rz: 2.4, z: -0.5 }, { y: 7.6, rx: 2.6, rz: 1.95, z: -0.3 }, { y: 9.8, rx: 2.62, rz: 1.75, z: -0.18 }, { y: 11.4, rx: 2.5, rz: 1.55, z: -0.1 }, { y: 12.5, rx: 2.05, rz: 1.35, z: -0.02 }, { y: 13.2, rx: 1.4, rz: 1.15, z: 0.08 }], { n, arc: [0.62, TAU - 0.62], thick: 0.22 }), cloak, -0.3);
  // The cloth over her head falls forward on both sides of the face.
  const hood = loft([{ y: 12.5, rx: 1.75, rz: 1.25, z: 0.05 }, { y: 13.3, rx: 1.22, rz: 1.2, z: 0.2 }, { y: 14.2, rx: 1.12, rz: 1.34, z: 0.42 }, { y: 15.1, rx: 1.1, rz: 1.42, z: 0.6 }, { y: 15.8, rx: 0.92, rz: 1.24, z: 0.62 }, { y: 16.25, rx: 0.55, rz: 0.8, z: 0.55 }, { y: 16.42, rx: 0.1, rz: 0.2, z: 0.5 }], { n: d ? 10 : 26, arc: [0.66, TAU - 0.66], thick: 0.2 });
  const brow = tube([[-0.86, 12.9, 1.05], [-0.88, 14.1, 1.52], [-0.82, 15, 1.86], [-0.46, 15.7, 2], [0, 15.92, 2.04], [0.46, 15.7, 2], [0.82, 15, 1.86], [0.88, 14.1, 1.52], [0.86, 12.9, 1.05]], [0.1], d ? 3 : 6);
  const gown = fold(loft([{ y: -0.5, rx: 2.5, rz: 2.9, z: 0.1 }, { y: 1.2, rx: 2.3, rz: 2.55, z: 0.1 }, { y: 4.4, rx: 1.95, rz: 1.95, z: 0.05 }, { y: 7.4, rx: 1.6, rz: 1.5, z: 0.1 }, { y: 9.2, rx: 1.5, rz: 1.25, z: 0.1 }, { y: 11.6, rx: 1.7, rz: 1.2, z: 0.05 }, { y: 12.8, rx: 1.2, rz: 0.95, z: 0.1 }, { y: 13.6, rx: 0.55, rz: 0.6, z: 0.25 }], { n: d ? 10 : 56 }), (a, y) => (d ? 1 : 1 + (0.1 * Math.sin(a * 11 + 0.12 * y) + 0.05 * Math.sin(a * 19 + 0.1 * y)) * Math.min(1, Math.max(0.12, (10.6 - y) / 5))), 0.1);
  // The knee of the leg she is putting forward pushes the cloth out.
  const step = warp(gown, (x, y, z) => { const k = Math.exp(-(((x + 0.9) / 0.9) ** 2) - (((y - 4.6) / 2.6) ** 2)) * (z > 0 ? 0.75 : 0); return [x, y, z + k]; });
  const face = xf(visage({ w: 0.74, h: 1.92, d: 0.92, nose: 0.9, full: 0.9, ...(d ? { far: true } : {}) }), { p: [-0.04, 13.5, 0.42], r: [0.56, -0.2, 0.07] }), wimple = loft([{ y: 11.7, rx: 1.35, rz: 1.02, z: 0.22 }, { y: 12.7, rx: 1.05, rz: 0.98, z: 0.3 }, { y: 13.4, rx: 0.78, rz: 0.86, z: 0.5 }, { y: 14.1, rx: 0.84, rz: 0.84, z: 0.56 }, { y: 14.8, rx: 0.82, rz: 0.8, z: 0.6 }], { n: d ? 8 : 22 });
  const sleeves: Poly[] = []; for (const s of [-1, 1]) sleeves.push(tube([[s * 1.75, 12.2, 0.2], [s * 2.42, 10.7, 0.75], [s * 2.3, 9.35, 1.5], [s * 1.35, 9.1, 2.6]], [0.6, 0.62, 0.6, 0.46], d ? 6 : 11), xf(loft([{ y: -2.9, rx: 0.08, rz: 0.36 }, { y: -1.6, rx: 0.2, rz: 0.66 }, { y: 0, rx: 0.42, rz: 0.7 }], { n: d ? 6 : 12 }), { p: [s * 2.05, 9.2, 1.9] }));
  // Him: head back over one of her arms, knees over the other, one hand down towards the water.
  const k9 = d ? 6 : 13, limb = (pts: readonly V3[], r: readonly number[]): Poly => tube(pts, r, k9);
  const man = [limb([[-3.05, 10.75, 2.1], [-2.55, 11.0, 2.2], [-1.9, 10.95, 2.35], [-1, 10.6, 2.5], [0, 10.2, 2.6], [0.9, 10.1, 2.65], [1.7, 10.55, 2.6], [2.35, 10.75, 2.6], [2.75, 10.1, 2.7], [2.95, 8.8, 2.75], [3.0, 7.7, 2.7], [3.05, 7.35, 2.85], [3.08, 7.1, 3.15]], [0.2, 0.36, 0.74, 0.76, 0.66, 0.7, 0.62, 0.5, 0.45, 0.36, 0.26, 0.26, 0.12]), xf(loft([{ y: 0, rx: 0.24, rz: 0.26 }, { y: 0.35, rx: 0.42, rz: 0.48 }, { y: 0.85, rx: 0.46, rz: 0.52 }, { y: 1.2, rx: 0.26, rz: 0.3 }], { n: k9 }), { p: [-2.85, 10.85, 2.15], r: [0.1, 0, 2.05] }), limb([[-1.75, 10.6, 3.0], [-1.95, 9.3, 3.35], [-1.85, 8.1, 3.4], [-1.8, 7.5, 3.4], [-1.86, 6.9, 3.42]], [0.32, 0.25, 0.2, 0.2, 0.07])], bands: Poly[] = [];
  // What of the cloth has come loose hangs down before her, nearly to the water.
  const loose = skin(d ? 2 : 9, d ? 3 : 12, (i, j) => { const u = i / (d ? 2 : 9) - 0.5, t = j / (d ? 3 : 12); return [0.2 + u * (2 - 0.8 * t) + 0.2 * t, 9.7 - t * 4.6, 2.95 - 0.35 * t + 0.13 * Math.sin(u * 15 + t * 1.5) * (0.3 + t)]; }, 60), back = skin(d ? 2 : 9, d ? 3 : 12, (i, j) => { const u = i / (d ? 2 : 9) - 0.5, t = j / (d ? 3 : 12); return [0.2 + u * (2 - 0.8 * t) + 0.2 * t, 9.7 - t * 4.6, 2.87 - 0.35 * t + 0.13 * Math.sin(u * 15 + t * 1.5) * (0.3 + t)]; }, 60, true);
  const shoe = (x: number, z: number, up: number, tip: number): Poly => xf(loft([{ y: 0, rx: 0.56, rz: 1.3 }, { y: 0.34, rx: 0.56, rz: 1.26 }, { y: 0.72, rx: 0.46, rz: 0.8, z: -0.36 }, { y: 1.3, rx: 0.4, rz: 0.46, z: -0.62 }], { n: d ? 7 : 16 }), { p: [x, up, z], r: [tip, -0.05, 0] });
  return [part(join(mantle, hood, brow, step, face, wimple, ...sleeves), carved), part(join(...man, ...bands, loose, back), { ...carved, c: (f) => (f.g % 9 === 0 ? '#9d9684' : '#c8c0ac') }), part(join(shoe(-0.95, 3.1, 0, 0), shoe(0.95, 1.9, 0.12, 0.2)), dry)];
}

/** A bed hewn out of the floor, a hollow for the head. 0, 1: somebody in it. 2: nobody any more. 3: nobody, and the cloth on the ground. */
function bed(v: number, d: Detail): Prop {
  const q = dice(v + 40), out: Prop = [part(join(xf(block(1.02, 0.5, 2.3, { y0: -0.15, bev: d ? 0 : 0.05, tx: 0.95, tz: 0.97 }), {}), xf(block(1.14, 0.14, 2.44, { y0: 0.35, bev: d ? 0 : 0.035 }), { r: [0, (q() - 0.5) * 0.03, 0] })), hewn)];
  if (v < 2) { const lying = xf(loft([{ y: -1.02, rx: 0.15, rz: 0.12 }, { y: -0.8, rx: 0.14, rz: 0.14 }, { y: -0.2, rx: 0.21, rz: 0.17 }, { y: 0.35, rx: 0.3, rz: 0.2 }, { y: 0.62, rx: 0.31, rz: 0.18 }, { y: 0.76, rx: 0.16, rz: 0.14 }, { y: 0.95, rx: 0.15, rz: 0.15 }, { y: 1.08, r: 0.05 }], { n: d ? 5 : 8 }), { r: [-Q, 0, 0], p: [0, 0.65, 0] }); out.push(part(lying, wrap)); if (!d) out.push(part(join(...[-0.14, 0.14].map((x) => xf(block(0.13, 0.2, 0.3, { bev: 0.02 }), { p: [x, 0.62, 1.12], r: [-0.5, 0, 0] }))), lead)); }
  else if (v === 3 && !d) out.push(part(skin(5, 6, (i, j) => [0.35 + i * 0.16 + 0.05 * Math.sin(j * 1.7), Math.max(0.03, 0.52 - i * 0.2 + 0.04 * Math.sin(i * 2 + j)), -0.3 + j * 0.2 + 0.06 * Math.sin(i * 1.9)], 60, true), wrap));
  if (v === 1 && !d) out.push(part(join(...[[-0.4, 0.9, 0.16], [-0.34, 1.04, 0.09], [0.42, 0.96, 0.12]].map(([x, z, h]) => xf(block(0.07, h!, 0.07, { y0: 0.48, bev: 0 }), { p: [x!, 0, z!] }))), wax), part(join(...[[-0.4, 0.9, 0.16], [0.42, 0.96, 0.12]].map(([x, z, h]) => xf(block(0.06, 0.16, 0.06, { y0: 0.49 + h!, bev: 0, tx: 0.2, tz: 0.2 }), { p: [x!, 0, z!] }))), flame));
  return out;
}
const Q = Math.PI / 2;
/** Rock that was left standing when everything round it was carried out. On one side somebody has begun to cut an arch. */
function pillar(v: number, d: Detail): Prop {
  const q = dice(v + 90), ph = q() * 6, body = warp(loft([{ y: -1, rx: 2.1, rz: 1.9 }, { y: 0.5, rx: 1.65, rz: 1.5 }, { y: 2.2, rx: 1.3, rz: 1.2 }, { y: 4.2, rx: 1.35, rz: 1.25 }, { y: 6, rx: 1.9, rz: 1.75 }, { y: 7.6, rx: 3, rz: 2.8 }, { y: 9.4, rx: 4.6, rz: 4.3 }, { y: 14, rx: 5.4, rz: 5 }], { n: d ? 6 : 11, cut: true }), (x, y, z) => { const a = Math.atan2(x, z), k = 1 + 0.12 * Math.sin(a * 3 + y * 0.5 + ph) + 0.06 * Math.sin(a * 7 - y); return [x * k, y, z * k]; });
  const out: Prop = [part(body, living(hewn))]; if (d) return out;
  out.push(part(join(...archStones(1, 2.3, 0, 0.16, 0.3, 5).map((p) => xf(p, { p: [0, 0, 1.62] })), xf(block(1.5, 0.14, 0.9, { bev: 0.03 }), { p: [0, 1.02, 1.6] })), { ...hewn, c: '#7b786b' }), part(xf(wall(-0.5, 0.5, 8, () => 1.1, (x) => 2.3 + pointed(1, x), -0.1, 0.02), { p: [0, 0, 1.6] }), { c: '#16191b', v: 0, top: 0, surf: 'none' }), part(join(...[-0.22, 0.05, 0.27].map((x, i) => xf(block(0.09, 0.16 + 0.1 * i, 0.09, { y0: 1.09, bev: 0 }), { p: [x, 0, 1.86] }))), wax), part(join(...[-0.22, 0.05, 0.27].map((x, i) => xf(block(0.075, 0.18, 0.075, { y0: 1.26 + 0.1 * i, bev: 0, tx: 0.2, tz: 0.2 }), { p: [x, 0, 1.86] }))), flame));
  out.push(part(join(...Array.from({ length: 4 }, () => { const a = q() * TAU; return xf(rock(q, 0.3 + q() * 0.35, { cuts: 5 }), { p: [Math.sin(a) * 2, 0.05, Math.cos(a) * 1.9] }); })), living(hewn)));
  return out;
}

/** The screen between those who pay and those who sing: three doors, and between them lattices one looks through. Along z, doors at -10.6, -0.6 and 9. */
function rood(_v: number, d: Detail): Prop {
  const doors: readonly (readonly [number, number, number])[] = [[-10.6, 3.4, 5], [-0.6, 6, 5.6], [9, 3.4, 5]], wood: Poly[] = [], gold: Poly[] = [], lights: Poly[] = [], sticks: Poly[] = [], z0 = -13.2, z1 = 12.6, put = (p: Poly): Poly => xf(p, { r: [0, -Q, 0] });
  // Here x runs along the screen; `put` turns it into the church.
  const spans: [number, number][] = []; let at = z0; for (const [m, w] of doors) { spans.push([at, m - w / 2]); at = m + w / 2; } spans.push([at, z1]);
  for (const [a, b] of spans) {
    const w = b - a, n = Math.max(1, Math.round(w / 0.62)); wood.push(xf(block(w, 1.3, 0.34, { bev: d ? 0 : 0.04 }), { p: [(a + b) / 2, 0.65, 0] }), xf(block(w, 0.2, 0.5, { bev: 0.03 }), { p: [(a + b) / 2, 1.38, 0] }));
    for (const e of [a, b]) wood.push(xf(block(0.42, 6.5, 0.56, { y0: 0, bev: d ? 0 : 0.05 }), { p: [e, 0, 0] }));
    for (let i = 1; i < n; i++) { const x = a + (w * i) / n; wood.push(xf(block(0.1, 3.5, 0.16, { y0: 1.4, bev: 0 }), { p: [x, 0, 0] })); }
    if (!d) for (let i = 0; i < n; i++) { const x = a + (w * (i + 0.5)) / n, r = w / n / 2; wood.push(tube([[x - r, 4.5, 0], [x - r * 0.75, 5, 0], [x, 5.35, 0], [x + r * 0.75, 5, 0], [x + r, 4.5, 0]], [0.06], 4), tube(Array.from({ length: 7 }, (_, k): V3 => [x + Math.sin((k / 6) * TAU) * r * 0.55, 5.72 + Math.cos((k / 6) * TAU) * r * 0.55, 0]), [0.045], 3)); if (i % 2 === 0) gold.push(xf(block(w / n - 0.2, 0.7, 0.04, { bev: 0 }), { p: [x, 0.7, -0.19] }), xf(block(w / n - 0.2, 0.7, 0.04, { bev: 0 }), { p: [x, 0.7, 0.19] })); }
  }
  // Over the doors: arches of oak, and a beam as long as the church is wide.
  for (const [m, w, h] of doors) wood.push(xf(wall(m - w / 2, m + w / 2, d ? 6 : 14, (x) => Math.min(6.2, h - 0.35 + 0.7 * Math.sqrt(Math.max(0, 1 - ((x - m) / (w / 2)) ** 2))), () => 6.3, -0.12, 0.12), {}));
  wood.push(xf(block(z1 - z0, 0.46, 1.5, { bev: d ? 0 : 0.05 }), { p: [(z0 + z1) / 2, 6.6, 0] }), xf(block(z1 - z0, 0.18, 1.9, { bev: 0.03 }), { p: [(z0 + z1) / 2, 6.92, 0] }));
  if (!d) for (let i = 0; i <= 42; i++) { const x = z0 + 0.3 + (i / 42) * (z1 - z0 - 0.6); if (i % 13 === 7) continue; for (const e of [-0.8, 0.8]) sticks.push(xf(block(0.07, 0.75, 0.07, { y0: 7, bev: 0 }), { p: [x, 0, e] })); if (i % 5 === 2) { lights.push(xf(block(0.05, 0.12, 0.05, { y0: 8.02, bev: 0, tx: 0.2, tz: 0.2 }), { p: [x, 0, -0.8] })); gold.push(xf(block(0.1, 0.2, 0.1, { y0: 7.82, bev: 0 }), { p: [x, 0, -0.8] })); } }
  for (const e of [-0.8, 0.8]) wood.push(xf(block(z1 - z0, 0.12, 0.16, { bev: 0 }), { p: [(z0 + z1) / 2, 7.78, e] }));
  // Where other churches have a cross: her shoes, on a small beam of their own, over the middle door.
  const m = doors[1]![0], shoe = (x: number, z: number): Poly => xf(loft([{ y: 0, rx: 0.3, rz: 0.72 }, { y: 0.2, rx: 0.3, rz: 0.7 }, { y: 0.42, rx: 0.25, rz: 0.42, z: -0.2 }, { y: 0.78, rx: 0.22, rz: 0.25, z: -0.34 }], { n: d ? 6 : 12 }), { p: [x, 9.7, z], r: [0, Math.PI, 0] });
  wood.push(xf(block(0.26, 2.7, 0.26, { y0: 7, bev: 0.03 }), { p: [m - 1.1, 0, 0] }), xf(block(0.26, 2.7, 0.26, { y0: 7, bev: 0.03 }), { p: [m + 1.1, 0, 0] }), xf(block(3.2, 0.2, 1.7, { bev: 0.04 }), { p: [m, 9.6, 0] })); gold.push(shoe(m - 0.42, 0.1), shoe(m + 0.42, -0.22));
  const out: Prop = [part(put(join(...wood, ...sticks)), oak)]; if (gold.length) out.push(part(put(join(...gold)), gilt)); if (lights.length) out.push(part(put(join(...lights)), flame));
  return out;
}

export const STONE_PIECES: Readonly<Record<string, Piece>> = {
  abbey_orla: { build: (v) => orla(v, 0), plain: (v) => orla(v, 1), bake: true, lod: 130 }, abbey_bed: { variants: 4, build: (v) => bed(v, 0), plain: (v) => bed(v, 1), bake: false, lod: 24, hide: 110 },
  abbey_pillar: { variants: 3, build: (v) => pillar(v, 0), plain: (v) => pillar(v, 1), bake: true, lod: 60 }, abbey_rood: { build: (v) => rood(v, 0), plain: (v) => rood(v, 1), bake: true, lod: 90 },
};
