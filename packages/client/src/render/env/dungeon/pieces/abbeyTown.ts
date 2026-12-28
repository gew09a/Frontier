import { ROPE_POSTS, groundOf } from '@frontier/shared';
import { block, cloth, join, loft, tube, xf, type Paint, type Poly, type V3 } from '../../../materials/geo/index.ts';
import { skin, type Detail } from '../../kit/carpentry.ts';
import { part, type Prop } from '../../kit/prop.ts';
import { dice, TAU, type Piece } from './common.ts';

/** What people go on doing in the town and on the terraces: a market where nothing is sold, washing that never dries, and what runs out of the Press. */
const oak: Paint = { c: (f) => (f.g % 4 === 0 ? '#5a4a38' : '#46392c'), v: 0.09, top: 0.18, surf: 'timber' }, tin: Paint = { c: (f) => (f.g % 3 ? '#77706a' : '#5f5a55'), v: 0.06, top: 0.25, surf: 'metal' }, copper: Paint = { c: (f) => (f.g % 3 ? '#a8713c' : '#7f5630'), v: 0.12, top: 0.3, surf: 'metal' };
const lamp: Paint = { c: '#ffbb62', glow: 0.95, v: 0.03, top: 0, surf: 'none' }, ware: Paint = { c: (f) => ['#6a6355', '#77705f', '#4f5a58', '#80735a'][f.g % 4]!, v: 0.1, top: 0.2, surf: 'cloth' };
const SAIL = [['#8a5a3c', '#6d4a35'], ['#7f8268', '#676b57'], ['#8d8064', '#716750'], ['#5d6a70', '#4b575e']] as const;

/** A booth: four posts, a sheet that has held rain for a very long time, empty trays, a lamp. */
function booth(v: number, d: Detail): Prop {
  const q = dice(v * 17 + 3), w = 3, dp = 1.8, col = SAIL[v % 4]!, wood: Poly[] = [], n = d ? 2 : 7;
  for (const x of [-1, 1]) for (const z of [-1, 1]) wood.push(xf(block(0.11, z > 0 ? 2.35 : 2.75, 0.11, { y0: -0.2, bev: 0 }), { p: [(x * w) / 2, 0, (z * dp) / 2], r: [0, 0, (q() - 0.5) * 0.05] }));
  wood.push(xf(block(w - 0.1, 0.07, 0.95, { bev: 0 }), { p: [0, 0.92, 0.36] }), xf(block(w - 0.2, 0.6, 0.05, { bev: 0 }), { p: [0, 0.55, 0.8] })); for (const z of [-1, 1]) wood.push(tube([[-w / 2 - 0.1, z > 0 ? 2.2 : 2.58, (z * dp) / 2], [w / 2 + 0.1, z > 0 ? 2.2 : 2.58, (z * dp) / 2]], [0.05], 4));
  // It hangs through between the poles, and over the front a flap in points.
  const sag = (i: number, j: number, up: number): V3 => { const u = i / n, t = j / n; return [(u - 0.5) * (w + 0.35), 2.66 - 0.4 * t - 0.3 * Math.sin(u * Math.PI) * Math.sin(t * Math.PI) * (1 + 0.4 * Math.sin(v * 3 + u * 6)) + up, -dp / 2 - 0.12 + t * (dp + 0.3)]; }, flap = (i: number, j: number): V3 => { const u = i / (n * 2), e = sag(u * n, n, 0); return [e[0], e[1] - j * (0.2 + (i % 2 ? 0.16 : 0)), e[2] + 0.02 * j]; };
  const out: Prop = [part(join(...wood), oak), part(join(skin(n, n, (i, j) => sag(i, j, 0.015), 50, true), skin(n, n, (i, j) => sag(i, j, -0.015), 50), skin(n * 2, 1, flap, 30), skin(n * 2, 1, flap, 30, true)), { c: (f) => col[Math.floor(f.x * 1.6 + 9) % 2]!, v: 0.08, top: 0.12, surf: 'cloth', sway: (x, y) => 0.05 * Math.cos((x / (w + 0.4)) * Math.PI) + Math.max(0, 2.2 - y) * 0.2 })];
  out.push(part(xf(block(0.2, 0.3, 0.2, { bev: 0 }), { p: [0.9, 1.92, 0.55] }), lamp)); if (d) return out;
  out.push(part(join(...Array.from({ length: 4 }, (_, i) => xf(block(0.52, 0.08, 0.62, { bev: 0.01 }), { p: [-1.05 + i * 0.68, 1, 0.38], r: [0.12, (q() - 0.5) * 0.2, 0] }))), ware), part(join(tube([[0.9, 2.3, 0.55], [0.9, 2.08, 0.55]], [0.012], 3), ...[-1, 1].map((e) => xf(block(0.03, 0.34, 0.03, { bev: 0 }), { p: [0.9 + e * 0.11, 1.92, 0.66] })), xf(block(0.28, 0.05, 0.28, { bev: 0 }), { p: [0.9, 2.09, 0.55] })), tin));
  out.push(...bowl(v, d, [-0.2 + q() * 0.4, 0.96, 0.62])); return out;
}
/** Over the stair behind the toll: a roof between its walls, and a stepped gable at either end. Its middle is that of the hole; the way in looks to +z. */
function hatchRoof(v: number): Prop {
  const d = v < 0;
  const wide = 7.3, long = 8, slope = Math.atan2(2.7, wide / 2), run = Math.hypot(2.7, wide / 2) + 0.25, slabs = [-1, 1].map((e) => xf(block(run, 0.16, long + 0.5, { bev: 0 }), { p: [(e * wide) / 4, 5.15, 0], r: [0, 0, -e * slope] })), gable: Poly[] = [];
  for (const z of [-1, 1]) for (let i = 0; i < 6; i++) gable.push(xf(block(wide + 0.5 - i * 1.26, 0.64, 0.5, { bev: d ? 0 : 0.03 }), { p: [0, (z > 0 ? 3.5 : 3.6) + i * 0.6, (z * long) / 2] }));
  return [part(join(...slabs), { c: (f) => ['#454d52', '#39414a', '#4b5357'][Math.floor(f.x * 2 + 40) % 3]!, v: 0.08, top: 0.14, surf: 'slate' }), part(join(...gable), { c: (f) => (f.g % 3 ? '#7f7969' : '#6a6456'), v: 0.08, top: 0.2, surf: 'stone' })];
}
/** Two pennies in a bowl beside a door. The dead bring what they are asked for. */
function bowl(v: number, _d: Detail, p: V3 = [0, 0, 0]): Prop {
  const q = dice(v + 61);
  return [part(xf(loft([{ y: 0, r: 0.08 }, { y: 0.03, r: 0.1 }, { y: 0.1, r: 0.17 }, { y: 0.1, r: 0.145 }, { y: 0.05, r: 0.09 }], { n: 9 }), { p }), { c: '#8d8778', v: 0.05, top: 0.1, surf: 'plaster' }), part(join(...[0, 1].map(() => xf(loft([{ y: 0, r: 0.035 }, { y: 0.012, r: 0.035 }], { n: 7 }), { p: [p[0] + (q() - 0.5) * 0.12, p[1] + 0.07 + q() * 0.02, p[2] + (q() - 0.5) * 0.12], r: [0.2, 0, 0.25] }))), copper)];
}
/** Between two attics: a line of shirts, the largest first. They have not dried and nobody takes them in. */
function washing(_v: number, d: Detail): Prop {
  const L = 5.6, at = (x: number): number => 0.22 * ((x / (L / 2)) ** 2 - 1), shirts: Poly[] = [], n = 7;
  for (let i = 0; i < n; i++) { const s = 1 - i * 0.105, x = -L / 2 + 0.5 + i * 0.76; shirts.push(xf(cloth({ w0: 0.33 * s, w1: 0.36 * s, len: 0.95 * s, cols: d ? 1 : 4, rows: d ? 1 : 3, pleat: 0.03 }), { p: [x, at(x), 0], r: [0.05 * Math.sin(i * 2), 0, 0] })); if (!d) for (const e of [-1, 1]) shirts.push(xf(cloth({ w0: 0.1 * s, w1: 0.09 * s, len: 0.62 * s, cols: 2, rows: 2, pleat: 0.02 }), { p: [x + e * 0.36 * s, at(x) - 0.02, 0.01], r: [0, 0, e * 0.32] })); }
  return [part(tube([[-L / 2, 0, 0], [-1.4, at(-1.4), 0], [0, at(0), 0], [1.4, at(1.4), 0], [L / 2, 0, 0]], [0.02], 3), { c: '#8a7c60', surf: 'cloth' }), part(join(...shirts), { c: (f) => ['#b7b2a0', '#a9a595', '#c1b79e'][f.g % 3]!, v: 0.05, top: 0.1, surf: 'cloth', sway: (_x, y) => Math.max(0, -y) * 0.17 })];
}

/** Here pilgrims took their hats off, and a good many never came back for them. 0: a rail with pegs. 1: some on the ground, with a stone on them against a wind that has not blown for two years. */
function hats(v: number, d: Detail): Prop {
  const q = dice(v * 31 + 7), felt: Poly[] = [], straw: Poly[] = [], wood: Poly[] = [], stones: Poly[] = [], n = d ? 7 : 13;
  const hat = (p: V3, r: V3, k: number, wide: number): Poly => { const droop = 0.05 + q() * 0.05, ph = q() * 6; const h = loft([{ y: 0, r: 0.3 * wide }, { y: 0.014, r: 0.3 * wide }, { y: 0.02, r: 0.15 }, { y: 0.1, r: 0.145 }, { y: 0.17, rx: 0.11, rz: 0.13 }, { y: 0.175, rx: 0.02, rz: 0.03 }], { n }); return xf({ ...h, crease: 28, p: h.p.map((c, i, all) => { if (i % 3 !== 1) return c; const x = all[i - 1]!, z = all[i + 1]!, l = Math.hypot(x, z); return c - (l > 0.16 ? droop * ((l - 0.15) / 0.15) * (1 + 0.8 * Math.sin(Math.atan2(x, z) * 2 + ph)) : 0); }) }, { p, r, s: k }); };
  if (v === 0) {
    for (const x of [-1.5, 0.05, 1.5]) wood.push(xf(block(0.13, 1.5, 0.13, { y0: -0.2, bev: d ? 0 : 0.02 }), { p: [x, 0, 0], r: [0, 0, (q() - 0.5) * 0.09] })); wood.push(xf(block(3.5, 0.13, 0.08, { bev: d ? 0 : 0.015 }), { p: [0, 1.22, 0.03], r: [0, 0, 0.02] }));
    for (let i = 0; i < 9; i++) { const x = -1.55 + i * 0.39; wood.push(xf(block(0.035, 0.035, 0.2, { bev: 0 }), { p: [x, 1.24, 0.14], r: [-0.2, 0, 0] })); if (i === 2 || i === 7) continue; (q() < 0.35 ? straw : felt).push(hat([x, 1.2, 0.16], [1.35 + q() * 0.2, (q() - 0.5) * 0.4, 0], 0.9 + q() * 0.25, 0.9 + q() * 0.3)); }
    felt.push(hat([0.95, 0.02, 0.6], [0, 1, 0.05], 1, 1.1));
  } else for (let i = 0; i < 6; i++) { const a = q() * 6, r = 0.25 + q() * 0.9, x = Math.sin(a) * r, z = Math.cos(a) * r * 0.8; (i % 3 === 1 ? straw : felt).push(hat([x, 0.03 + i * 0.004, z], [i === 4 ? 2.9 : 0, a, 0.06], 0.95 + q() * 0.2, 0.9 + q() * 0.35)); if (i < 3) stones.push(xf(block(0.13, 0.1, 0.16, { bev: 0.03 }), { p: [x, 0.23, z], r: [0, a, 0.1] })); }
  return [...(wood.length ? [part(join(...wood), oak)] : []), part(join(...felt), { c: (f) => ['#6a5646', '#7d6850', '#56605c', '#8a6650'][Math.floor(f.g / 11) % 4]!, v: 0.08, top: 0.16, surf: 'cloth' }), ...(straw.length ? [part(join(...straw), { c: '#9a8552', v: 0.12, top: 0.18, surf: 'cloth' })] : []), ...(stones.length ? [part(join(...stones), { c: '#8c8674', v: 0.06, top: 0.16, surf: 'stone' })] : [])];
}

/** Just before the face of the wall that falls between two points, at a share of its height: it leans out towards its foot. */
const c0 = (a: { x: number; z: number }, b: { x: number; z: number }, t: number): readonly [number, number] => { const l = Math.hypot(b.x - a.x, b.z - a.z) || 1, k = 0.5 * l + 0.3 + 0.64 * t; return [a.x + ((b.x - a.x) / l) * k, a.z + ((b.z - a.z) / l) * k]; };
/** A lantern on a pole, for whoever walks beside a barrow. Its light is what one sees of him from across the valley. */
const poleLamp = (): Prop => [part(join(tube([[0, 0.1, 0], [0.02, 1.2, 0], [0, 2.35, 0.02], [0, 2.5, 0.2], [0, 2.42, 0.34]], [0.026, 0.026, 0.022, 0.02, 0.016], 5), xf(block(0.24, 0.05, 0.24, { bev: 0 }), { p: [0, 2.34, 0.34] }), xf(block(0.2, 0.04, 0.2, { bev: 0 }), { p: [0, 1.98, 0.34] })), oak), part(xf(block(0.17, 0.32, 0.17, { bev: 0, tx: 0.86, tz: 0.86 }), { p: [0, 2.16, 0.34] }), lamp)];
/** What one takes along if there is not much time: a cloth with four corners. */
const bundle = (v: number): Prop => [part(join(xf(loft([{ y: 0, rx: 0.13, rz: 0.12 }, { y: 0.1, rx: 0.23, rz: 0.2 }, { y: 0.24, rx: 0.21, rz: 0.19 }, { y: 0.34, rx: 0.07, rz: 0.07 }, { y: 0.4, r: 0.09 }, { y: 0.44, r: 0.02 }], { n: 9 }), {}), ...[0, 1, 2, 3].map((i) => xf(cloth({ w0: 0.05, w1: 0.02, len: 0.14, cols: 1, rows: 1 }), { p: [0, 0.42, 0], r: [0.9, (i * TAU) / 4 + 0.4, 0] }))), { c: ['#7d5b48', '#5f6b66', '#80745a'][v % 3]!, v: 0.09, top: 0.14, surf: 'cloth' })];
/** A candle in a hand, with nothing to keep the wind from it; there is none. */
const handCandle = (): Prop => [part(xf(block(0.045, 0.24, 0.045, { bev: 0 }), { p: [0, 1.12, 0] }), { c: '#d3c8a6', v: 0.03, surf: 'plaster' }), part(xf(block(0.035, 0.1, 0.035, { bev: 0, tx: 0.2, tz: 0.2 }), { p: [0, 1.29, 0] }), lamp)];
/** For grapes, once. */
const basket = (): Prop => [part(xf(loft([{ y: 0, r: 0.15 }, { y: 0.26, r: 0.22 }, { y: 0.28, r: 0.235 }, { y: 0.26, r: 0.19 }, { y: 0.08, r: 0.14 }], { n: 9 }), { p: [0, 0.72, 0] }), { c: (f) => (f.g % 2 ? '#7a6744' : '#66563a'), v: 0.1, top: 0.12, surf: 'cloth' })];

/** The gutter from the Press: over the wall, along the terrace, over the next, across the yard and down behind the Vine Gate. In the world's metres. */
export const COURSE: readonly (readonly [number, number])[] = [[-44.4, 98.9], [-45, 97.4], [-45.6, 94.8], [-43.4, 91], [-41.8, 87.4], [-41.6, 84.4], [-46, 80.6], [-54, 77], [-62.4, 73], [-63.6, 70.6], [-65, 67.4], [-69.4, 61.6], [-77, 57], [-84.4, 54.6], [-87, 51.8]];
/** Every step of its way, from the Press to where it goes into the ground. */
export function courseOf(): { x: number; y: number; z: number; nx: number; nz: number }[] {
  const g = groundOf('drowned_abbey').tiers[0]!, pts: { x: number; y: number; z: number; nx: number; nz: number }[] = [];
  for (let i = 0; i + 1 < COURSE.length; i++) { const [ax, az] = COURSE[i]!, [bx, bz] = COURSE[i + 1]!, l = Math.hypot(bx - ax, bz - az), n = Math.max(1, Math.round(l / 0.8)); for (let k = 0; k < n; k++) { const t = k / n, x = ax + (bx - ax) * t, z = az + (bz - az) * t; pts.push({ x, z, y: g.inside(x, z) ? g.height(x, z) : NaN, nx: -(bz - az) / l, nz: (bx - ax) / l }); } }
  let last = pts.find((p) => Number.isFinite(p.y))!.y; for (const p of pts) { if (!Number.isFinite(p.y) || p.y > last + 0.4) p.y = last; last = p.y; }
  return pts;
}
function gutter(): Prop {
  const pts = courseOf(), W = 0.34, stones: Poly[] = [], red: Poly[] = [], soaked: Poly[] = [], bright: Poly[] = [], q = dice(77);
  for (let i = 0; i + 1 < pts.length; i++) {
    const a = pts[i]!, b = pts[i + 1]!, drop = a.y - b.y, at = (p: typeof a, s: number, up: number): V3 => [p.x + p.nx * s, p.y + up, p.z + p.nz * s];
    // Over a wall it goes a step out and then straight down.
    if (drop > 1.2) { const o: V3 = [b.x + (b.x - a.x) * 0.8, a.y + 0.36, b.z + (b.z - a.z) * 0.8], e = (s: number, y: number, k: number): V3 => [o[0] + a.nx * s + (b.x - a.x) * k, y, o[2] + a.nz * s + (b.z - a.z) * k]; for (let r = 0; r < 5; r++) { const w0 = W * (1.5 + 0.35 * Math.sin(r * 2.3)), w1 = W * (1.5 + 0.35 * Math.sin((r + 1) * 2.3)); soaked.push(skin(1, 1, (u, j) => { const t = (r + j) / 5; return [c0(a, b, t)[0] + a.nx * (u - 0.5) * 2 * (j ? w1 : w0), a.y + 0.1 - (a.y + 0.1 - b.y) * t, c0(a, b, t)[1] + a.nz * (u - 0.5) * 2 * (j ? w1 : w0)]; }, 60), skin(1, 1, (u, j) => { const t = (r + j) / 5; return [c0(a, b, t)[0] + a.nx * (u - 0.5) * 2 * (j ? w1 : w0), a.y + 0.1 - (a.y + 0.1 - b.y) * t, c0(a, b, t)[1] + a.nz * (u - 0.5) * 2 * (j ? w1 : w0)]; }, 60, true)); } for (const [m, w, far] of [[-0.55, 0.15, 0.3], [-0.1, 0.24, 0], [0.42, 0.11, 0.55]] as const) for (const flip of [false, true]) red.push(skin(1, 6, (u, j) => { const k = (u - 0.5) * 2, z = m * W + k * w * (1 - 0.07 * j) + 0.05 * Math.sin(j * 1.7 + m * 9); return j === 0 ? at(a, z, 0.36 - (flip ? 0.02 : 0)) : e(z, a.y + 0.3 - ((a.y + 0.3 - b.y) * (j - 1)) / 5, 0.1 * j + far * 0.16 - (flip ? 0.03 : 0)); }, 60, flip)); stones.push(xf(block(1.5, 0.2, 1.5, { bev: 0.04 }), { p: [(a.x + o[0]) / 2, a.y + 0.2, (a.z + o[2]) / 2], r: [0, Math.atan2(a.nx, a.nz), 0] })); continue; }
    red.push(skin(2, 1, (u, j) => at(j ? b : a, (u - 1) * W, 0.1), 60)); { const w0 = 0.5 + 0.35 * Math.sin(i * 0.9), w1 = 0.5 + 0.35 * Math.sin((i + 1) * 0.9); soaked.push(skin(4, 1, (u, j) => { const p = j ? b : a, k = (u / 2 - 1) * (W + 0.36 + (j ? w1 : w0)); return at(p, k, 0.035 - 0.012 * Math.abs(u - 2)); }, 60)); bright.push(skin(1, 1, (u, j) => { const n = i + j; return at(j ? b : a, 0.13 * Math.sin(n * 1.3) + (u - 0.5) * (0.07 + 0.05 * Math.sin(n * 2.1)), 0.108); }, 60)); }
    if (i % 2 === 0) for (const s of [-1, 1]) if (q() > 0.07) stones.push(xf(block(1.5 + q() * 0.12, 0.3, 0.24, { y0: -0.12, bev: 0.03 }), { r: [0, Math.atan2(-(b.z - a.z), b.x - a.x) + (q() - 0.5) * 0.06, -Math.atan2(drop, 0.8) * -1 * 0], p: [(a.x + b.x) / 2 + a.nx * s * (W + 0.12), (a.y + b.y) / 2, (a.z + b.z) / 2 + a.nz * s * (W + 0.12)] }));
  }
  return [part(join(...stones), { c: (f) => (f.g % 3 ? '#77715f' : '#8d8672'), v: 0.08, top: 0.16, surf: 'stone' }), part(join(...soaked), { c: (f) => (f.g % 3 ? '#3a2526' : '#33211f'), v: 0.08, top: 0.02, surf: 'stone' }), part(join(...bright), { c: '#a83a44', glow: 0.12, v: 0.05, top: 0.1, surf: 'none' }), part(join(...red), { c: (f) => (f.g % 3 ? '#470c16' : '#5a121c'), glow: 0.03, v: 0.05, top: 0.1, surf: 'none' })];
}

/** A post with an iron eye at its top, stayed with two struts: the town has tied its washing to it for years. */
const ropePost = (v: number, d: Detail): Prop => { const q = dice(v * 13 + 5), n = d ? 4 : 7; return [part(join(tube([[0, -0.3, 0], [0.03, 3, 0.02], [0, 6, 0]], [0.13, 0.11, 0.09], n), ...[-1, 1].map((s) => tube([[s * 0.62, -0.2, 0.05], [0.02, 1.5, 0]], [0.055, 0.045], d ? 3 : 5)), xf(block(0.5, 0.1, 0.12, { bev: 0.02 }), { p: [0, 5.82, 0], r: [0, q() * 0.6, 0] })), oak), part(join(xf(loft([{ y: -0.05, r: 0.13 }, { y: 0.05, r: 0.13 }], { n: d ? 5 : 9 }), { p: [0, 6.02, 0], r: [Math.PI / 2, 0, 0] })), tin)]; };
/** The rope itself, from the windlass to the top of the harbour gate, as thick as a wrist, with a rag on it here and there so that nobody runs into it on horseback. */
function harbourRope(): Prop {
  const g = groundOf('drowned_abbey').tiers[0]!, at = (x: number, z: number, up: number): V3 => [x, g.height(x, z) + up, z], ends: V3[] = [at(-72.4, 60.6, 1.1), ...ROPE_POSTS.map(([x, z]) => at(x, z, 6.02)), at(45.6, 37.6, 5.4)], rope: Poly[] = [], rags: Poly[] = [], q = dice(88);
  for (let i = 0; i + 1 < ends.length; i++) { const a = ends[i]!, b = ends[i + 1]!, l = Math.hypot(b[0] - a[0], b[2] - a[2]), n = 7, sag = Math.min(0.9, l * 0.035), p = (t: number): V3 => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t - sag * 4 * t * (1 - t), a[2] + (b[2] - a[2]) * t]; rope.push(tube(Array.from({ length: n + 1 }, (_, k) => p(k / n)), [0.035], 4)); for (const t of [0.3, 0.68]) if (q() > 0.25) { const [x, y, z] = p(t); rags.push(xf(cloth({ w0: 0.12, w1: 0.2, len: 0.5 + 0.3 * q(), cols: 2, rows: 2, pleat: 0.02 }), { p: [x, y - 0.02, z], r: [0, q() * 3, 0] })); } }
  return [part(join(...rope), { c: (f) => (f.g % 2 ? '#8a7a58' : '#6f6148'), v: 0.1, top: 0.1, surf: 'cloth' }), part(join(...rags), { c: (f) => ['#9a4a38', '#b7a37c', '#8a3f35'][f.g % 3]!, v: 0.08, top: 0.1, surf: 'cloth', sway: (_x, y) => Math.max(0, -y) * 0.02 })];
}

export const TOWN_PIECES: Readonly<Record<string, Piece>> = {
  abbey_booth: { variants: 4, build: (v) => booth(v, 0), plain: (v) => booth(v, 1), bake: true, lod: 40, hide: 260 }, abbey_hats: { variants: 2, build: (v) => hats(v, 0), plain: (v) => hats(v, 1), bake: true, lod: 26, hide: 110 }, abbey_bowl: { variants: 3, build: (v) => bowl(v, 0), hide: 24 },
  abbey_hatchroof: { build: hatchRoof, plain: hatchRoof, lod: 30 }, abbey_polelamp: { build: poleLamp }, abbey_basket: { build: basket }, abbey_bundle: { variants: 3, build: bundle }, abbey_handcandle: { build: handCandle }, abbey_washing: { build: (v) => washing(v, 0), plain: (v) => washing(v, 1), bake: true, lod: 40, hide: 200 }, abbey_redline: { build: gutter, bake: true, hide: 500 }, abbey_ropepost: { build: (v) => ropePost(v, 0), plain: (v) => ropePost(v, 1), bake: false, lod: 26, hide: 160 }, abbey_harbourrope: { build: harbourRope, bake: true, hide: 400 },
};
