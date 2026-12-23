import type { HostStructureKind } from '@frontier/shared';
import { card } from '../../../materials/geo/index.ts';
import type { KitEntry } from '../structures.ts';
import { openCage } from './camp.ts';
import { CLAY, IRON, SAWN, TAU, WHITE, block, brick, join, lash, loft, part, polar, rnd, rock, sheet, standard, stones, trunk, trunkPaint, tube, xf, type Detail, type Paint, type Poly, type Prop, type V3 } from './parts.ts';

/**
 * What is left when somebody has said no, and what is left where nobody could. Charcoal shows the bark's
 * pattern in squares; everything burnt here has it, and grass is already coming up between.
 */
const CHAR: Paint = { c: (f) => (f.g % 4 === 1 ? '#3c3634' : f.g % 7 === 3 ? '#575150' : '#282322'), v: 0.12, top: 0.22, surf: 'bark' }, SOOT: Paint = { c: '#2b2725', v: 0.08, top: 0.05, surf: 'earth' };
const scorch = (r: () => number, w: number, dd: number, at: V3 = [0, 0, 0]): Prop[number] => part(xf(loft([{ y: -0.12, r: 1 }, { y: 0.05, r: 0.72 }], { n: 13 }), { p: at, s: [w * (0.95 + r() * 0.1), 1, dd] }), SOOT);
const weeds = (seed: number, list: readonly (readonly [number, number])[], s = 0.6): Prop => { const r = rnd(seed), q: Poly = { p: [], f: [], g: [], uv: [], crease: 0 }; for (const [x, z] of list) for (let k = 0; k < 3; k++) { const a = r() * TAU; card('tussock', [x + (r() - 0.5) * 0.3, -0.02, z + (r() - 0.5) * 0.3], [Math.sin(a) * 0.3, 1, Math.cos(a) * 0.3], [Math.cos(a), 0, -Math.sin(a)], s, s * (0.7 + r() * 0.5), q); } return [part(q, { c: '#7d9048', v: 0.16, top: 0, flatUp: true, sway: (_x, y) => Math.max(0, y) * 0.06 })]; };

function palisadeBurnt(v: number, d: Detail): Prop {
  const r = rnd(1201 + v), n = d ? 6 : 11, logs: Poly[] = [];
  for (let i = 0; i < n; i++) { const x = -2.9 + (i * 5.8) / (n - 1), h = 0.35 + r() * r() * 2.6 * (i % 4 === v % 4 ? 0.2 : 1); logs.push(trunk(r, [x, 0, (r() - 0.5) * 0.2], h, 0.25 * (0.8 + r() * 0.2), { lean: [(r() - 0.5) * 0.4, (r() - 0.5) * 0.5], n: d ? 4 : 7, deep: 2.2 })); }
  if (!d) for (let i = 0; i < 4; i++) { const x = -2 + r() * 4, a = r() * 6; logs.push(tube([[x - Math.sin(a) * 1.3, 0.12, 1.0 + Math.cos(a) * 0.7], [x + Math.sin(a) * 1.3, 0.26, 1.0 - Math.cos(a) * 0.7]], [0.2, 0.09], 6)); }
  return [part(join(...logs), CHAR), ...(d ? [] : [scorch(r, 3.2, 1.7, [0, 0, 0.4]), ...weeds(v + 3, [[-2.4, 0.7], [0.4, -0.6], [1.9, 1.2]])])];
}
function gateBurnt(v: number, d: Detail): Prop {
  const r = rnd(1211 + v), logs: Poly[] = []; for (const s of [-1, 1]) for (const [x, z, h, w] of [[3.4, 0.35, s > 0 ? 4.6 : 2.2, 0.36], [4.1, 0, s > 0 ? 3.1 : 5.2, 0.42], [3.6, -0.5, 1.6, 0.32]] as const) logs.push(trunk(r, [s * x, 0, z], h, w * 0.92, { lean: [s * 0.2, 0], n: d ? 5 : 8 }));
  logs.push(tube([[4.0, 4.3, 0.2], [3.7, 0.4, 2.6], [3.6, 0.2, 3.0]], [0.2, 0.24, 0.12], d ? 4 : 7)); if (d) return [part(join(...logs), CHAR)];
  return [part(join(...logs), CHAR), scorch(r, 1.6, 1.3, [-3.8, 0, 0]), scorch(r, 1.6, 1.3, [3.8, 0, 0]), part(sheet([[[1.2, 0.1, 2.0], [2.0, 0.36, 2.1], [2.7, 0.08, 1.8]], [[1.0, 0.08, 2.8], [1.9, 0.12, 2.9], [2.8, 0.05, 2.9]]]), { c: (f) => (f.g % 3 ? '#6b665f' : '#3b3633'), v: 0.1, surf: 'cloth' }), ...weeds(v + 9, [[-2.9, 0.9], [4.6, 1.1], [3.1, -1.2]])];
}
function towerBurnt(v: number, d: Detail): Prop {
  const r = rnd(1221 + v), logs: Poly[] = []; for (const [s, z, h] of [[-1, -1, 4.6], [1, -1, 1.7], [-1, 1, 2.8], [1, 1, 0.9]] as const) logs.push(tube([[s * 1.62, -2.4, z * 1.62], [s * 1.55, h * 0.5, z * 1.55], [s * 1.4, h, z * 1.4]], [0.24, 0.2, 0.09], d ? 4 : 7));
  logs.push(tube([[-1.3, 3.8, -1.3], [0.6, 0.9, 1.8], [1.0, 0.2, 2.6]], [0.12, 0.13, 0.08], d ? 3 : 6), ...(d ? [] : Array.from({ length: 6 }, () => { const a = r() * 6, x = (r() - 0.5) * 2, z = (r() - 0.5) * 2; return xf(block(1.6 + r(), 0.09, 0.34), { p: [x, 0.25 + r() * 0.4, z], r: [(r() - 0.5) * 0.6, a, (r() - 0.5) * 0.7] }); })));
  return [part(join(...logs), CHAR), scorch(r, 2.3, 2.2), ...(d ? [] : weeds(v + 13, [[1.8, 0.4], [-0.9, 2.0], [0.2, -1.9]]))];
}
function beaconCold(v: number, d: Detail): Prop {
  const r = rnd(1231 + v), logs = [tube([[2.0, -2, 0.5], [1.6, 1.6, 0.4], [1.2, 3.1, 0.3]], [0.32, 0.27, 0.12], d ? 5 : 8), tube([[-1.9, 0.1, -1.0], [0.6, 0.18, 0.4], [4.4, 0.12, 2.4]], [0.28, 0.24, 0.13], d ? 5 : 8), tube([[-1.4, 0.1, 1.8], [-2.2, 0.16, -2.2], [-3.4, 0.1, -5.4]], [0.28, 0.23, 0.13], d ? 5 : 8)];
  return [part(join(...logs), CHAR), scorch(r, 2.7, 2.4), part(xf(loft([{ y: 0, r: 0.35 }, { y: 0.5, r: 1.05 }, { y: 1.05, r: 1.2 }], { n: d ? 6 : 10, capTop: false }), { p: [1.5, 0.75, 1.5], r: [1.25, 0.6, 0.3] }), IRON), ...(d ? [] : [part(join(stones(r, 9, 1.9, 0.3)), { c: '#3b3634', v: 0.12, surf: 'stone' }), ...weeds(v + 17, [[-1.2, 0.8], [1.2, -1.6], [2.8, 1.2], [-2.2, -1.2]])])];
}
function tentBurnt(v: number, d: Detail): Prop {
  const r = rnd(1241 + v), out: Prop = [scorch(r, 2.1, 2.7), part(join(tube([[-0.9, -0.2, 2.6], [0.12, 2.3, 2.5]], [0.06, 0.04], 5), tube([[0.95, -0.2, 2.6], [-0.1, 1.7, 2.55]], [0.06, 0.03], 5), tube([[0.05, 2.1, 2.5], [0.4, 0.3, -1.6]], [0.07, 0.04], d ? 3 : 5)), CHAR)]; if (d) return out;
  return [...out, part(sheet([[[-1.7, 0.06, -2.2], [-0.6, 0.42, -2.0], [0.5, 0.12, -2.2], [1.6, 0.05, -1.9]], [[-1.9, 0.05, -0.6], [-0.5, 0.3, -0.5], [0.6, 0.55, -0.4], [1.8, 0.06, -0.5]], [[-1.3, 0.04, 0.7], [-0.4, 0.14, 0.9], [0.5, 0.2, 0.6], [1.3, 0.04, 0.9]]]), { c: (f) => (f.g % 5 === 1 ? '#6d6862' : f.g % 3 ? '#413b38' : '#2c2725'), v: 0.12, surf: 'cloth' }), ...weeds(v + 21, [[-1.8, 1.2], [1.5, 1.6]])];
}
/** Somebody kicked it over. It takes a good kick. */
function hearthOut(_v: number, d: Detail): Prop {
  const r = rnd(1251), shard = (x: number, z: number, a: number, s: number): Poly => xf(sheet([[[-0.4, 0, 0], [0, 0.1, 0.1], [0.38, 0, 0.02]], [[-0.3, 0.05, 0.42], [0.05, 0.2, 0.48], [0.4, 0.06, 0.4]], [[-0.12, 0, 0.75], [0.06, 0.08, 0.8], [0.2, 0, 0.7]]], 0.09), { s, r: [0, a, 0], p: [x, 0.05, z] });
  const half: Poly = loft([{ y: 0, r: 0.42 }, { y: 0.16, r: 0.6 }, { y: 0.52, r: 0.8, tx: 0.5 }], { n: d ? 7 : 13, capTop: false }); const inn = loft([{ y: 0.1, r: 0.5 }, { y: 0.5, r: 0.74, tx: 0.5 }], { n: d ? 7 : 13, capTop: false, capBot: false }); inn.f = inn.f.flatMap((_, i, f) => (i % 3 ? [] : [f[i]!, f[i + 2]!, f[i + 1]!]));
  return [part(xf(half, { r: [0.5, 0.4, 0.3] }), CLAY), part(xf(inn, { r: [0.5, 0.4, 0.3] }), { c: '#241d1a', v: 0.05, top: 0 }), ...(d ? [] : [part(join(shard(0.9, 0.5, 0.6, 1), shard(-0.9, 0.7, 2.6, 0.8), shard(0.3, 1.3, 4.1, 0.7), shard(-0.4, -1.1, 1.2, 0.85)), CLAY), scorch(r, 1.5, 1.4, [0.3, 0, 0.5]), part(join(...Array.from({ length: 5 }, () => xf(rock(r, 0.13, { detail: 0, cuts: 2 }), { p: [r() * 1.4 - 0.2, 0.06, r() * 1.2] }))), CHAR), ...weeds(5, [[-0.9, -0.2]])])];
}
function engineBurnt(v: number, d: Detail): Prop {
  const r = rnd(1261 + v); return [part(join(tube([[-1.35, 0.3, -2.7], [-1.3, 0.3, 2.6]], [0.17], d ? 4 : 7), tube([[1.35, 0.3, -1.4], [1.5, 0.25, 2.8]], [0.17], d ? 4 : 7), tube([[-1.4, 0.32, 0], [1.4, 0.32, 0.2]], [0.13], 5), tube([[-1.35, 0.2, 1.8], [-1.0, 2.2, 0.6]], [0.15, 0.08], d ? 4 : 6), tube([[0.4, 0.4, 2.0], [0.9, 0.7, -1.2], [2.2, 0.2, -4.0]], [0.19, 0.15, 0.07], d ? 4 : 7)), CHAR), scorch(r, 2.2, 3.0), ...(d ? [] : [part(xf(loft([{ y: -0.7, r: 0.6 }, { y: 0, r: 0.76, tz: 0.3 }], { n: 11 }), { p: [-0.2, 0.55, 1.6], r: [0.7, 0.3, 0] }), CLAY), ...weeds(v + 31, [[1.9, 1.2], [-1.9, -1.0]])])];
}
/** Not a flag: nobody has had time to agree on one. A bedsheet, dyed in whatever the kitchen had. */
function freeBanner(v: number, d: Detail): Prop {
  const c = ['#3f6f8a', '#5f7f3f', '#b0823a'][v]!; return [part(join(tube([[0, -0.8, 0], [0.12, 4.6, 0]], [0.075, 0.045], d ? 4 : 6), tube([[-0.62, 4.2, 0.05], [0.8, 4.3, 0.05]], [0.035], d ? 3 : 5)), SAWN), ...standard([0.1, 4.2, 0.08], 1.25, 1.7, d, { seed: 61 + v, torn: 0.1, stiff: 0.09, plain: true, colour: c }), ...(d ? [] : [part(join(xf(block(1.1, 0.16, 0.05), { p: [0.1, 3.4, 0.12] }), xf(block(0.16, 1.2, 0.05), { p: [0.1, 3.4, 0.12] })), { ...WHITE, c: '#ded4bc', sway: (_x, y) => Math.max(0, 4.2 - y) * 0.09 }), part(stones(rnd(v), 6, 0.28, 0.2), { c: '#77716a', v: 0.1, surf: 'stone' })])];
}
function freeShelter(v: number, d: Detail): Prop {
  const c = ['#9c8a62', '#7a8a6a', '#a07a54'][v]!, r = rnd(1281 + v), out: Prop = [part(join(...[-1.7, 1.7].flatMap((x) => [tube([[x, -0.4, 1.2], [x, 2.1, 1.15]], [0.07], d ? 3 : 6), tube([[x, -0.4, -1.3], [x, 1.1, -1.3]], [0.07], d ? 3 : 6)]), tube([[-1.9, 2.1, 1.15], [1.9, 2.1, 1.15]], [0.06], d ? 3 : 5)), SAWN), part(sheet([[[-2.0, 2.02, 1.5], [-0.7, 1.98, 1.5], [0.7, 1.96, 1.5], [2.0, 2.02, 1.5]], [[-1.95, 1.72, 0.1], [-0.7, 1.58, 0.1], [0.7, 1.6, 0.1], [1.95, 1.72, 0.1]], [[-1.95, 1.12, -1.4], [-0.7, 1.05, -1.42], [0.7, 1.05, -1.42], [1.95, 1.12, -1.4]], [[-2.0, 0.05, -1.75], [-0.7, 0.05, -1.75], [0.7, 0.05, -1.75], [2.0, 0.05, -1.75]]]), { c: (f) => (f.g % 7 === 2 ? '#6d6650' : c), v: 0.07, surf: 'cloth' })]; if (d) return out;
  return [...out, part(join(...[-0.9, 0.5].map((x) => xf(rock(r, 1, { detail: 1, cuts: 0, rough: 0.1 }), { p: [x, 0.1, -0.5], s: [0.5, 0.14, 0.95] }))), { c: '#7d6a4e', v: 0.12, surf: 'cloth' }), part(join(xf(block(0.7, 0.5, 0.5, { y0: 0 }), { p: [1.35, 0, 0.4], r: [0, 0.2, 0] })), SAWN), part(join(lash([-1.7, 2.1, 1.15], 0.1), lash([1.7, 2.1, 1.15], 0.1)), { c: '#a48e62', surf: 'none' })];
}
/** A chimney, two walls, and the stove still in its place. */
function burntHouse(v: number, d: Detail): Prop {
  const r = rnd(1291 + v), M: Paint = { c: (f) => (f.y > 1.5 ? '#3a332f' : f.g % 5 === 1 ? '#8a8072' : f.g % 4 === 2 ? '#5b534a' : '#776e62'), v: 0.08, top: 0.1, fade: [0, 1.2, 0.72], surf: 'cobble' }, wallAt = (x0: number, z0: number, x1: number, z1: number, h: readonly number[]): Poly => { const n = h.length - 1, dx = x1 - x0, dz = z1 - z0, l = Math.hypot(dx, dz), nx = (-dz / l) * 0.2, nz = (dx / l) * 0.2, q: Poly = { p: [], f: [], g: [] }; h.forEach((y, i) => { const x = x0 + (dx * i) / n, z = z0 + (dz * i) / n; q.p.push(x + nx, -0.6, z + nz, x + nx, y, z + nz, x - nx, y, z - nz, x - nx, -0.6, z - nz); }); let g = 0; const f4 = (a: number, b: number, c: number, e: number): void => { q.f.push(a, c, b, a, e, c); q.g.push(g, g); g++; }; for (let i = 0; i < n; i++) { const a = i * 4, b = a + 4; f4(a, b, b + 1, a + 1); f4(a + 1, b + 1, b + 2, a + 2); f4(a + 2, b + 2, b + 3, a + 3); } f4(1, 2, 3, 0); f4(n * 4, n * 4 + 3, n * 4 + 2, n * 4 + 1); return q; };
  const out: Prop = [part(join(wallAt(-3, -2.4, 3, -2.4, [2.3, 1.7, 2.1, 1.2, 0.8]), wallAt(-3, 2.4, -3, -2.4, [0.7, 1.4, 1.2, 2.3]), wallAt(3, -2.4, 3, 2.4, [0.8, 0.5, 1.1, 0.6]), wallAt(-3, 2.4, -1, 2.4, [0.7, 0.9, 0.4]), wallAt(1, 2.4, 3, 2.4, [1.0, 0.8, 0.6])), M), part(xf(loft([{ y: -0.4, rx: 0.75, rz: 0.55, sq: 1 }, { y: 1.5, rx: 0.7, rz: 0.52, sq: 1 }, { y: 2.0, rx: 0.42, rz: 0.4, sq: 1 }, { y: 4.6 - v * 0.7, rx: 0.4, rz: 0.38, sq: 1 }], { n: 4, phase: Math.PI / 4 }), { p: [-1.9, 0, -1.9], s: [1.2, 1, 1.2] }), M), scorch(r, 3.0, 2.5)]; if (d) return out;
  return [...out, part(join(tube([[-2.6, 1.6, -1.6], [0.5, 0.5, 0.6], [1.6, 0.15, 1.6]], [0.14, 0.13, 0.08], 6), tube([[2.7, 0.9, -1.6], [0.4, 0.3, 0.2]], [0.13, 0.09], 6), tube([[-0.4, 0.2, -2.0], [1.4, 0.35, 1.2]], [0.12, 0.08], 6), ...Array.from({ length: 5 }, () => xf(block(1.2 + r(), 0.08, 0.26), { p: [(r() - 0.5) * 4, 0.12, (r() - 0.5) * 3], r: [(r() - 0.5) * 0.3, r() * 6, 0] }))), CHAR), part(xf(block(0.7, 0.55, 0.1), { p: [-1.9, 0.6, -1.3] }), { c: '#120f0d', surf: 'none' }), ...weeds(v + 41, [[2.2, 1.8], [-0.3, 2.9], [3.4, 0.5], [-3.3, 1.5], [0.8, -0.9]], 0.75)];
}
function burntBarn(v: number, d: Detail): Prop {
  const r = rnd(1301 + v), ribs: Poly[] = []; for (const [i, z] of [-5, -2.6, -0.1, 2.5, 5].entries()) { const h = [6.2, 5.6, 2.2, 4.4, 3.2][(i + v) % 5]!; for (const s of [-1, 1]) { const y = Math.min(h, 3.0); ribs.push(tube([[s * 4.3, -0.8, z], [s * 4.2, y, z]], [0.17, 0.13], d ? 4 : 6)); if (h > 3.4) ribs.push(tube([[s * 4.2, 3.0, z], [s * (4.2 - (h - 3) * 1.25), h, z]], [0.13, 0.05], d ? 4 : 6)); } }
  ribs.push(tube([[-4.2, 2.9, -5], [-4.2, 2.8, -0.1]], [0.12], 5), tube([[4.2, 2.9, -5], [4.2, 2.6, -2.4], [3.4, 0.4, 0.8]], [0.12, 0.1, 0.06], 5)); if (!d) for (let i = 0; i < 9; i++) ribs.push(xf(block(0.32, 2.2 * (0.4 + r() * 0.6), 0.07, { y0: 0 }), { p: [-4.35, 0, -4.6 + i * 0.38], r: [0, Math.PI / 2, (r() - 0.5) * 0.12] }));
  return [part(join(...ribs), CHAR), scorch(r, 4.5, 5.6), ...(d ? [] : [part(join(...Array.from({ length: 8 }, () => tube([[(r() - 0.5) * 7, 0.15, (r() - 0.5) * 9], [(r() - 0.5) * 7, 0.4, (r() - 0.5) * 9]], [0.11, 0.06], 5))), CHAR), ...weeds(v + 51, [[-3.2, 3.6], [2.6, 4.4], [0.4, -1.2], [4.9, -1.4], [-5, 1.2]], 0.85)])];
}
/** Five stumps and what was not worth taking. */
function felled(v: number, d: Detail): Prop {
  const r = rnd(1311 + v), stump: Poly[] = [], tops: Poly[] = [], logs: Poly[] = [], spots = [[-2.4, 1.2], [0.6, -2.2], [2.8, 0.8], [-0.6, 3.0], [-3.2, -2.0]].slice(0, d ? 3 : 5);
  for (const [x, z] of spots) { const w = 0.34 + r() * 0.2, h = 0.45 + r() * 0.35; stump.push(xf(loft([{ y: -0.3, r: w * 1.7 }, { y: 0.1, r: w * 1.15 }, { y: h, r: w, tx: (r() - 0.5) * 0.4 }], { n: d ? 5 : 9, capTop: false }), { p: [x! + r() * 0.6, 0, z! + r() * 0.6] })); tops.push(xf(loft([{ y: h - 0.03, r: w * 0.98 }, { y: h - 0.01, r: w * 0.97 }], { n: d ? 5 : 9 }), { p: [stump.at(-1)!.p.reduce((s, q, i) => (i % 3 === 0 ? s + q : s), 0) / (stump.at(-1)!.p.length / 3), 0, stump.at(-1)!.p.reduce((s, q, i) => (i % 3 === 2 ? s + q : s), 0) / (stump.at(-1)!.p.length / 3)] })); }
  logs.push(tube([[-0.6, 0.22, 0.2], [3.6, 0.26, -1.9]], [0.26, 0.17], d ? 5 : 8)); if (!d) logs.push(tube([[1.2, 0.3, -1.0], [2.0, 1.3, -0.4]], [0.07, 0.02], 4), tube([[2.2, 0.3, -1.3], [2.0, 0.9, -2.4]], [0.06, 0.02], 4), ...Array.from({ length: 7 }, () => { const x = (r() - 0.5) * 6, z = (r() - 0.5) * 6, a = r() * 6; return tube([[x, 0.05, z], [x + Math.sin(a) * 0.9, 0.12, z + Math.cos(a) * 0.9]], [0.045, 0.02], 3); }));
  return [part(join(...stump, ...logs), trunkPaint()), part(join(...tops), { c: '#c0a070', v: 0.08, top: 0, surf: 'none' }), ...(d ? [] : [part(join(...Array.from({ length: 16 }, () => xf(block(0.12, 0.03, 0.07), { p: [(r() - 0.5) * 5.4, 0.02, (r() - 0.5) * 5.4], r: [0, r() * 6, 0.2] }))), { c: '#c8ab7c', v: 0.12, surf: 'none' })])];
}
/** Dead long before the Host came, and popular with crows since. */
function crowTree(v: number, d: Detail): Prop {
  const r = rnd(1321 + v), limb = (a: number, y: number, l: number, up: number): Poly => tube([[0.1, y, 0], polar(a, l * 0.5, y + up * 0.4), polar(a + 0.4, l, y + up)], [0.13, 0.08, 0.02], d ? 3 : 5), out: Prop = [part(join(tube([[0, -0.6, 0], [0.15, 2, 0.1], [-0.1, 4.4, 0], [0.3, 6.2, 0.2]], [0.42, 0.3, 0.2, 0.03], d ? 5 : 8), limb(0.6, 3.0, 2.4, 1.6), limb(2.6, 3.7, 2.1, 1.8), limb(4.3, 2.6, 2.6, 1.0), limb(5.6, 4.4, 1.6, 1.4)), { c: '#6a6058', v: 0.08, top: 0.1, surf: 'bark' })]; if (d) return out;
  return [...out, part(join(...[[0.6, 2.3, 4.6], [2.9, 2.0, 5.4], [4.5, 2.0, 3.5]].map(([a, l, y]) => xf(join(xf(rock(r, 1, { detail: 1, cuts: 0, rough: 0 }), { s: [0.1, 0.1, 0.2] }), xf(rock(r, 0.08, { detail: 0, cuts: 0 }), { p: [0, 0.1, 0.17] }), xf(block(0.03, 0.03, 0.1), { p: [0, 0.1, 0.27] })), { p: polar(a!, l!, y! + 0.12), r: [0.2, a! + 1, 0] }))), { c: '#1f1d22', v: 0.05, top: 0.25, surf: 'none' })];
}
/** Broken off at the height at which the counting stopped. */
function wallBroken(v: number, d: Detail): Prop {
  const r = rnd(1331 + v), n = d ? 4 : 9, tops = Array.from({ length: n + 1 }, (_, i) => 0.9 + 2.3 * Math.abs(Math.sin(i * 1.3 + v)) * (0.5 + r() * 0.5)), q: Poly = { p: [], f: [], g: [] }; tops.forEach((y, i) => { const x = -3.05 + (6.1 * i) / n; q.p.push(x, -2.5, 1.25, x, y, 0.95, x, y, -0.95, x, -2.5, -1.25); }); let g = 0; const f4 = (a: number, b: number, c: number, e: number): void => { q.f.push(a, b, c, a, c, e); q.g.push(g, g); g++; }; for (let i = 0; i < n; i++) { const a = i * 4, b = a + 4; f4(a, b, b + 1, a + 1); f4(a + 1, b + 1, b + 2, a + 2); f4(a + 2, b + 2, b + 3, a + 3); } f4(1, 2, 3, 0); f4(n * 4, n * 4 + 3, n * 4 + 2, n * 4 + 1);
  return [part(q, brick(5, { soot: 0.6 })), ...(d ? [] : [part(join(...Array.from({ length: 16 }, () => { const s = 0.22 + r() * 0.4; return xf(block(s * 1.5, s * 0.8, s), { p: [(r() - 0.5) * 6, s * 0.2, (r() < 0.6 ? 1 : -1) * (1.3 + r() * 1.1)], r: [(r() - 0.5) * 0.7, r() * 6, (r() - 0.5) * 0.7] }); })), brick(3, { soot: 2 })), ...weeds(v + 61, [[-2.2, 1.8], [1.4, 2.2], [0.3, -1.9]])])];
}
const many = (variants: number, build: KitEntry['build'], plume?: KitEntry['plume']): KitEntry => ({ variants, build, ...(plume ? { plume } : {}) });
export const AFTER_KIT = {
  host_palisade_burnt: many(3, palisadeBurnt), host_gate_burnt: many(1, gateBurnt), host_tower_burnt: many(2, towerBurnt), host_beacon_cold: many(1, beaconCold), host_tent_burnt: many(2, tentBurnt), host_hearth_out: many(1, hearthOut), host_cage_open: many(2, openCage), host_engine_burnt: many(1, engineBurnt), host_wall_broken: many(3, wallBroken),
  free_banner: many(3, freeBanner), free_shelter: many(3, freeShelter), burnt_house: many(3, burntHouse), burnt_barn: many(2, burntBarn), felled: many(3, felled), crow_tree: many(2, crowTree),
} satisfies Partial<Record<HostStructureKind, KitEntry>>;
