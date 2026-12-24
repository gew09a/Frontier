import { mulberry32 } from '@frontier/shared';
import { block, cloth, join, loft, rock, tube, warp, xf, type Paint, type Poly, type V3 } from '../../../materials/geo/index.ts';
import { brass, iron, plank, rope, stone, timber, type Detail } from '../carpentry.ts';
import { PAL } from '../palette.ts';
import { part, type Prop } from '../prop.ts';

/** Sowhollow, Highfold and the Tithe Post: what is left when the people have gone, and what those who came for it do with it. */
const TAU = Math.PI * 2;
const bark: Paint = { c: (f) => (f.g % 3 ? '#5a4a38' : '#46392b'), v: 0.1, top: 0.14, surf: 'timber' }, earth: Paint = { c: (f) => (f.g % 3 ? '#4e3d2c' : '#5d4a36'), v: 0.1, top: 0.08, surf: 'earth' }, mud: Paint = { c: '#3a2d21', v: 0.05, top: 0.3, surf: 'none' };
const moss: Paint = { c: (f) => (f.g % 3 ? '#5c6a38' : '#6f7c42'), v: 0.13, top: 0.22, surf: 'leaf' }, straw: Paint = { c: '#9c8449', v: 0.1, top: 0.16, surf: 'thatch' }, bone: Paint = { c: '#c4b898', v: 0.06, top: 0.15 };
const ragged = (r: () => number, n: number, a: number, b: number, y: number, k: number): V3[] => Array.from({ length: n + 1 }, (_, i): V3 => { const q = (i / n) * TAU, m = 1 + (Math.sin(q * 3 + k) * 0.13 + Math.sin(q * 5 - k) * 0.08); return [Math.sin(q) * a * m, y + (r() - 0.5) * 0.08, Math.cos(q) * b * m]; });

// ── Sowhollow ───────────────────────────────────────────────────────────────────
/** Where they lie in the afternoon: a pool of black mud with a lip thrown up all round, and the prints of everybody who has been in it. */
export function wallow(v: number, d: Detail): Prop {
  const r = mulberry32(v + 60), lip = ragged(r, d ? 9 : 20, 2.7, 2.0, 0.05, v), pool = ragged(() => 0.5, d ? 9 : 20, 2.45, 1.75, 0.09, v), out: Prop = [part(tube(lip, lip.map((_, i) => 0.24 + 0.09 * Math.sin(i * 2.3 + v)), d ? 4 : 6), earth)];
  const p: Poly = { p: [0, 0.08, 0], f: [], g: [] }; pool.forEach((q) => p.p.push(...q)); for (let i = 1; i < pool.length; i++) { p.f.push(0, i, i + 1); p.g.push(0); }
  out.push(part(p, mud));
  if (!d) out.push(part(join(...Array.from({ length: 12 }, () => { const a = r() * TAU, q = 0.4 + r() * 1.4; return xf(rock(r, 0.1 + r() * 0.16, { detail: 0, cuts: 0, squash: [1.2, 0.35, 1] }), { p: [Math.sin(a) * q, 0.09, Math.cos(a) * q * 0.7] }); }), ...Array.from({ length: 7 }, () => { const a = r() * TAU; return xf(rock(r, 0.2 + r() * 0.14, { detail: 0, cuts: 0, squash: [1.3, 0.5, 1] }), { p: [Math.sin(a) * 3.2, 0.03, Math.cos(a) * 2.5] }); })), { ...earth, top: 0.18 }));
  return out;
}
/** Bramble that nobody has cut for three years. It has long arms, and in August it has berries. */
export function bramble(v: number, d: Detail): Prop {
  const r = mulberry32(v * 7 + 4), canes: Poly[] = [], leaves: Poly[] = [], n = d ? 5 : 13, R = [2.1, 1.7, 2.4][v]!, H = [1.9, 2.4, 1.6][v]!;
  for (let i = 0; i < n; i++) { const a = (i / n) * TAU + r() * 0.5, h = H * (0.62 + r() * 0.5), q = R * (0.7 + r() * 0.5), x = Math.sin(a), z = Math.cos(a), b = r() * 0.5; const pts: V3[] = [[x * b, -0.1, z * b], [x * (b + q * 0.3), h * 0.85, z * (b + q * 0.3)], [x * (b + q * 0.62), h, z * (b + q * 0.62)], [x * (b + q * 0.95), h * 0.55, z * (b + q * 0.95)], [x * (b + q * 1.12), 0.05, z * (b + q * 1.12)]]; canes.push(tube(pts, [0.05, 0.045, 0.035, 0.025, 0.015], d ? 3 : 4)); for (const k of d ? [2] : [1, 2, 2.6, 3]) { const u = Math.floor(k), t = k - u, p = pts[u]!, w = pts[Math.min(4, u + 1)]!; leaves.push(xf(rock(r, (0.34 + r() * 0.2) * (d ? 1.7 : 1), { detail: 0, cuts: 0, rough: 0.35, squash: [1.25, 0.6, 1.1] }), { p: [p[0] + (w[0] - p[0]) * t, p[1] + (w[1] - p[1]) * t, p[2] + (w[2] - p[2]) * t], r: [r(), r() * 6, r()] })); } }
  leaves.push(xf(rock(r, R * 0.62, { detail: d ? 0 : 1, cuts: 0, rough: 0.28, squash: [1, H / R * 0.75, 1] }), { p: [0, H * 0.36, 0] }));
  const out: Prop = [part(join(...canes), { c: '#5e3d38', v: 0.1, surf: 'timber' }), part(join(...leaves), { c: (f) => (f.g % 7 === 0 ? '#7a3f34' : f.g % 3 ? '#475a30' : '#5a6b38'), v: 0.14, top: 0.24, surf: 'leaf' })];
  if (!d) out.push(part(join(...Array.from({ length: 26 }, () => { const a = r() * TAU, q = R * (0.35 + r() * 0.75), h = H * (0.35 + r() * 0.55); return xf(rock(r, 0.06, { detail: 0, cuts: 0 }), { p: [Math.sin(a) * q, h, Math.cos(a) * q] }); })), { c: (f) => (f.g % 4 ? '#2a1c30' : '#7c2430'), v: 0.1, top: 0.4, surf: 'none' }));
  return out;
}
/** The big one sleeps here. Half a hedge, a door, somebody's fence, and straw from three farms. */
export function sowNest(_v: number, d: Detail): Prop {
  const r = mulberry32(19), sticks: Poly[] = [], n = d ? 12 : 34;
  for (let i = 0; i < n; i++) { const a = 0.55 + (i / n) * (TAU - 1.1), q = 2.35 + r() * 0.5, h = 0.35 + r() * 1.5, l = 1.1 + r() * 1.1; sticks.push(xf(tube([[-l, 0, 0], [0, 0.12 + r() * 0.15, 0], [l, -0.05, 0.1]], [0.06 + r() * 0.06, 0.07, 0.02], d ? 3 : 4), { p: [Math.sin(a) * q, h, Math.cos(a) * q], r: [(r() - 0.5) * 0.7, a + (r() - 0.5) * 0.9, (r() - 0.5) * 0.9] })); }
  const wall = Array.from({ length: d ? 9 : 17 }, (_, i): V3 => { const a = 0.6 + (i / (d ? 8 : 16)) * (TAU - 1.2); return [Math.sin(a) * 2.45, 0.42, Math.cos(a) * 2.45]; }), out: Prop = [part(tube(wall, wall.map((_, i, l) => 0.95 * (0.55 + 0.45 * Math.sin((i / (l.length - 1)) * Math.PI))), d ? 5 : 8), earth), part(join(...sticks), bark), part(xf(rock(r, 1.75, { detail: d ? 1 : 2, cuts: 0, rough: 0.09, squash: [1.05, 0.2, 1] }), { p: [0, 0.16, 0.1] }), straw)];
  if (!d) out.push(part(xf(join(block(1.05, 2.1, 0.09, { y0: -1.05 }), xf(block(1.0, 0.12, 0.13), { p: [0, 0.6, 0] }), xf(block(1.0, 0.12, 0.13), { p: [0, -0.6, 0] })), { p: [-1.9, 1.5, -1.5], r: [-0.5, 0.9, 0.35] }), { ...plank, c: '#5d4a34' }), part(join(...[[0.6, 0.9], [-0.5, 1.4], [1.1, -0.2]].map(([x, z], i) => xf(join(tube([[-0.35, 0, 0], [0.35, 0.05, 0]], [0.05, 0.045], 5), xf(rock(r, 0.09, { detail: 0 }), { p: [-0.38, 0, 0] }), xf(rock(r, 0.09, { detail: 0 }), { p: [0.38, 0.05, 0] })), { p: [x!, 0.42, z!], r: [0, i * 1.9, 0.1] }))), bone));
  return out;
}
/** Somebody has been digging, and has stopped: a hole with a ladder in it, boards, a heap of what came out, a spade still standing. */
export function dugPit(_v: number, d: Detail): Prop {
  const r = mulberry32(5), lip = ragged(r, d ? 8 : 16, 1.55, 1.25, 0.06, 2), out: Prop = [part(tube(lip, [0.26], d ? 4 : 6), earth), part(xf(loft([{ y: 0, r: 1 }, { y: 0.04, r: 0.98 }], { n: 14 }), { s: [1.42, 1, 1.12], p: [0, 0.02, 0] }), { c: '#15100c', v: 0, top: 0, surf: 'none' }), part(join(xf(rock(r, 1.35, { detail: d ? 1 : 2, cuts: 0, rough: 0.12, squash: [1.25, 0.6, 0.9] }), { p: [-2.3, 0.18, -0.6] }), xf(rock(r, 0.8, { detail: 1, cuts: 0, rough: 0.14, squash: [1.2, 0.55, 1] }), { p: [-1.5, 0.1, -1.7] })), { ...earth, c: '#6a553d' })];
  if (!d) out.push(part(join(...[-0.24, 0.24].map((x) => tube([[0.75 + x * 0.4, -0.3, -0.35 + x], [1.35 + x * 0.4, 1.35, -0.6 + x]], [0.045, 0.04], 4)), ...[0.25, 0.6, 0.95].map((h) => xf(block(0.05, 0.05, 0.56), { p: [0.86 + h * 0.36, h, -0.39 - h * 0.15] })), xf(block(2.6, 0.06, 0.3), { p: [0.2, 0.14, 1.25], r: [0, 0.12, 0.02] }), xf(block(2.2, 0.06, 0.26), { p: [0.1, 0.2, 1.05], r: [0, -0.2, 0.03] })), plank), part(join(tube([[-1.35, 0.2, 0.5], [-1.5, 1.35, 0.62]], [0.03, 0.03], 5), xf(block(0.2, 0.05, 0.05), { p: [-1.5, 1.37, 0.62] })), timber), part(xf(block(0.24, 0.34, 0.03), { p: [-1.33, 0.24, 0.49], r: [0.1, 0, 0.13] }), iron), part(join(...[0, 1, 2].map((i) => xf(rock(r, 0.13, { detail: 0 }), { p: [-2 + i * 0.35, 0.72 - i * 0.1, 0.2 + i * 0.1] }))), bone));
  return out;
}
/** It came over in the storm that put out the fire. The root stands up higher than the barn did, and one can go under it. */
export function fallenOak(_v: number, d: Detail): Prop {
  const r = mulberry32(13), out: Prop = [part(join(tube([[-3.6, 1.7, 0], [-1, 1.75, 0.15], [3, 1.45, 0.1], [7, 1.0, -0.5], [10, 0.75, -1.4]], [1.15, 1.0, 0.86, 0.6, 0.34], d ? 6 : 11), ...([[4.2, 1.5, 0.6, 5.6, 2.9, 2.6, 7.2, 3.3, 3.8], [6, 1.2, -0.6, 7, 2.6, -2.4, 8.8, 2.4, -3.8], [8, 0.95, -0.7, 9.8, 1.9, 0.8, 11.4, 1.5, 1.8], [2.2, 1.9, 0, 2.6, 3.4, 0.6, 3.6, 4.4, 1.0]] as const).map((b) => tube([[b[0], b[1], b[2]], [b[3], b[4], b[5]], [b[6], b[7], b[8]]], [0.36, 0.2, 0.05], d ? 4 : 6))), bark)];
  // The root plate: earth, stones, and arms in all directions.
  const arms: Poly[] = []; for (let i = 0; i < (d ? 8 : 17); i++) { const a = i * 2.4, q = 1.6 + r() * 1.7, y = 2.0 + Math.cos(a) * q * 0.95, z = Math.sin(a) * q; if (y < -0.2) continue; arms.push(tube([[-3.5, 1.8 + Math.cos(a) * 0.6, Math.sin(a) * 0.6], [-4.0 - r() * 0.3, 1.9 + (y - 1.9) * 0.65, z * 0.65], [-4.3 - r() * 0.9, y + (r() - 0.4) * 0.5, z]], [0.3, 0.17, 0.02], d ? 3 : 5)); }
  out.push(part(join(...arms), bark), part(xf(rock(r, 1, { detail: d ? 1 : 2, cuts: 0, rough: 0.2 }), { p: [-3.7, 1.95, 0], s: [0.62, 2.15, 2.2] }), earth));
  if (!d) out.push(part(join(...Array.from({ length: 7 }, () => { const a = r() * TAU, q = 0.6 + r() * 1.3; return xf(rock(r, 0.16 + r() * 0.16, { detail: 0 }), { p: [-4.2, 1.95 + Math.cos(a) * q, Math.sin(a) * q] }); })), stone(6, '#8a8272', '#6c6558')), part(join(...Array.from({ length: 8 }, (_, i) => xf(rock(r, 0.42 + r() * 0.2, { detail: 1, cuts: 0, rough: 0.2, squash: [1.4, 0.4, 0.9] }), { p: [-2 + i * 1.15, 2.62 - i * 0.16, (r() - 0.5) * 0.5] }))), moss));
  return out;
}

// ── Highfold ────────────────────────────────────────────────────────────────────
/** A wall as shepherds build it: chest-high, thicker at the foot, a row of stones on edge along the top; in one of three a hole a sheep can get through. */
export function foldWall(v: number, d: Detail): Prop {
  const r = mulberry32(v + 71), s = stone(2.2, '#b9b3a2', '#958f80'), hole = v === 1, out: Prop = [part(hole ? join(xf(block(1.55, 2.0, 0.7, { y0: -0.6, tz: 0.72 }), { p: [-1.25, 0, 0] }), xf(block(1.55, 2.0, 0.7, { y0: -0.6, tz: 0.72 }), { p: [1.25, 0, 0] }), xf(block(1.0, 0.6, 0.6), { p: [0, 1.1, 0] })) : block(4.04, 2.0, 0.72, { y0: -0.6, tz: 0.72 }), s)];
  if (d) out.push(part(xf(block(4.0, 0.24, 0.34), { p: [0, 1.48, 0] }), s));
  else { out.push(part(join(...Array.from({ length: 13 }, (_, i) => xf(rock(r, 0.24, { detail: 0, cuts: 4, squash: [0.5, 1, 1.05] }), { p: [-1.86 + i * 0.31, 1.5 + r() * 0.05, (r() - 0.5) * 0.06], r: [0, 0, 0.16 + (r() - 0.5) * 0.2] }))), { ...s, c: '#cdc7b6' }), part(join(...Array.from({ length: 3 }, () => xf(rock(r, 0.28 + r() * 0.12, { detail: 1, cuts: 0, rough: 0.2, squash: [1.5, 0.5, 0.8] }), { p: [(r() - 0.5) * 3.6, 0.7 + r() * 0.8, 0.26 * (r() < 0.5 ? 1 : -1)] }))), moss)); if (v === 2) out.push(part(xf(cloth({ w0: 0.5, w1: 0.62, len: 0.9, cols: 2, rows: 3, thick: 0.05 }), { p: [0.8, 1.52, 0.34], r: [0.08, 0, 0.05] }), { c: '#b9b09c', v: 0.08, surf: 'thatch' })); }
  return out;
}
/** Up on the brow there is one for every shepherd: stones piled the height of two men, a crook, a cloak. From below one takes them for people, and waves. */
export function stoneShepherd(v: number, d: Detail): Prop {
  const r = mulberry32(v * 3 + 8), s = stone(9, '#827f77', '#62605a'), n = d ? 6 : 9, lean = [0.05, -0.08, 0.03][v]!, out: Prop = [], body: Poly[] = [];
  const H = [4.6, 4.1, 5.1][v]!, k = H / 4.6; for (let i = 0; i < n; i++) { const t = i / (n - 1), q = (0.95 - t * 0.42 + (t > 0.7 ? 0.08 : 0)) * k; body.push(xf(rock(r, q, { detail: d ? 0 : 1, cuts: 5, squash: [1.05, (H * 0.8) / n / q * 0.72, 0.92] }), { p: [lean * t * H + (r() - 0.5) * 0.12, 0.18 + t * H * 0.78, (r() - 0.5) * 0.12], r: [0, r() * 3, 0] })); }
  body.push(xf(rock(r, 0.42 * k, { detail: d ? 0 : 1, cuts: 3 }), { p: [lean * H + 0.02, H * 0.94, 0.04] }), xf(rock(r, 0.55 * k, { detail: 0, cuts: 2, squash: [1.1, 0.24, 1] }), { p: [lean * H, H * 1.03, 0.02] }));
  out.push(part(join(...body), s));
  out.push(part(tube([[1.15 * k, -0.1, 0.25], [1.08 * k, 3.3 * k, 0.22], [1.0 * k, 4.0 * k, 0.22], [0.72 * k, 4.22 * k, 0.22], [0.5 * k, 3.98 * k, 0.22]], [0.06, 0.055, 0.05, 0.045, 0.03], d ? 4 : 6), timber));
  out.push(part(xf(cloth({ w0: 1.5 * k, w1: 2.0 * k, len: 2.5 * k, cols: d ? 2 : 5, rows: d ? 2 : 6, thick: 0.05, hem: (u) => 0.22 * Math.abs(Math.sin(u * 6 + v)) }), { p: [lean * H * 0.7, H * 0.8, -0.5 * k], r: [-0.13, Math.PI, 0] }), { c: ['#5a5048', '#48505a', '#5c4a3a'][v]!, v: 0.1, surf: 'cloth', sway: (_x, y) => Math.max(0, H * 0.78 - y) * 0.09 }));
  if (!d) out.push(part(join(...Array.from({ length: 6 }, (_, i) => xf(rock(r, 0.22 + r() * 0.2, { detail: 0 }), { p: [Math.sin(i * 1.1) * 1.15, 0.05, Math.cos(i * 1.1) * 1.05] }))), s), part(xf(loft([{ y: 0.12, r: 0.02 }, { y: 0.08, r: 0.08 }, { y: -0.06, r: 0.12 }], { n: 7 }), { p: [0.5 * k, 3.86 * k, 0.22] }), brass));
  return out;
}
/** The flock, put away neatly: on a rail, by the legs, each in a wrapping of its own. */
export function hungFlock(v: number, d: Detail): Prop {
  const r = mulberry32(v + 15), silk: Paint = { c: (f) => (f.g % 4 ? '#c9ccd2' : '#aeb2bc'), v: 0.06, top: 0.2, surf: 'none' }, out: Prop = [part(join(...[-1, 1].flatMap((s) => [tube([[s * 1.9, -0.2, 0.5], [s * 1.75, 2.75, 0]], [0.09, 0.07], d ? 4 : 5), tube([[s * 1.9, -0.2, -0.5], [s * 1.75, 2.75, 0]], [0.09, 0.07], d ? 4 : 5)]), tube([[-2.1, 2.7, 0], [0, 2.62, 0], [2.1, 2.7, 0]], [0.09, 0.09], 5)), timber)];
  for (const [i, x] of (v ? [-1.0, 0.7] : [-1.2, 0, 1.15]).entries()) { const l = 1.25 + r() * 0.25, y = 2.5; out.push(part(join(tube([[x, 2.62, 0], [x, y - 0.18, 0]], [0.04, 0.09], 5), xf(loft([{ y: 0, r: 0.1 }, { y: -0.3, rx: 0.3, rz: 0.26 }, { y: -0.75, rx: 0.42, rz: 0.36 }, { y: -l + 0.12, rx: 0.32, rz: 0.28 }, { y: -l, r: 0.12 }].reverse(), { n: d ? 6 : 10 }), { p: [x, y - 0.1, 0], r: [0, i, 0.03 * (i - 1)] })), silk)); if (!d) out.push(part(xf(rock(r, 0.15, { detail: 1, cuts: 0, squash: [0.8, 1.3, 0.9] }), { p: [x + 0.05, y - 0.14 - l, 0.1], r: [0.5, 0, 0] }), { c: '#3a3230', v: 0.06 }), part(join(...[0, 1, 2].map((k) => tube([[x - 0.32, y - 0.5 - k * 0.24, 0.25], [x, y - 0.62 - k * 0.22, 0.37], [x + 0.33, y - 0.46 - k * 0.26, 0.24]], [0.015], 3))), { ...silk, c: '#e2e4ea' })); }
  return out;
}

// ── The Tithe Post ──────────────────────────────────────────────────────────────
const grey: Paint = { c: '#8b8a84', v: 0.07, surf: 'cloth' }, pale: Paint = { c: '#c6c1b4', v: 0.05, surf: 'cloth' };
/** What everything here is about: a beam ten metres up, a cart in the one pan, and in the other whatever they say a cart weighs. */
export function titheScale(_v: number, d: Detail): Prop {
  const y = 8.4, tilt = 0.13, out: Prop = [part(join(...[[-1.5, -1.2], [1.5, -1.2], [-1.5, 1.2], [1.5, 1.2]].map(([x, z]) => tube([[x!, -0.4, z!], [x! * 0.16, y - 0.3, z! * 0.16]], [0.24, 0.17], d ? 4 : 6)), ...(d ? [] : [2.2, 4.6].flatMap((h) => { const k = 1 - (h / y) * 0.84; return [-1, 1].flatMap((s) => [xf(block(3.0 * k, 0.16, 0.14), { p: [0, h, s * 1.2 * k] }), xf(block(0.14, 0.16, 2.4 * k), { p: [s * 1.5 * k, h, 0] })]); }))), timber), part(xf(join(block(11.4, 0.36, 0.3, { bev: 0.05 }), ...[-1, 1].map((s) => xf(block(0.34, 0.6, 0.44), { p: [s * 5.6, -0.05, 0] }))), { p: [0, y, 0], r: [0, 0, tilt] }), { ...timber, c: '#4c3f33' }), part(xf(loft([{ y: -0.32, r: 0.3 }, { y: 0.32, r: 0.3 }], { n: 9 }), { p: [0, y, 0], r: [Math.PI / 2, 0, 0] }), iron)];
  for (const s of [-1, 1]) {
    const px = s * 5.6 * Math.cos(tilt), py = y + s * 5.6 * Math.sin(tilt) - 0.3, low = py - (s < 0 ? 4.7 : 4.5); out.push(part(join(...[[-1.25, -0.9], [1.25, -0.9], [-1.25, 0.9], [1.25, 0.9]].map(([x, z]) => tube([[px, py, 0], [px + x!, low, z!]], [0.03, 0.03], 3))), iron), part(xf(join(block(2.9, 0.16, 2.2, { bev: 0.03 }), xf(block(3.0, 0.14, 0.12), { p: [0, 0.12, 1.08] }), xf(block(3.0, 0.14, 0.12), { p: [0, 0.12, -1.08] })), { p: [px, low, 0], r: [0, 0, -tilt * 0.2] }), plank));
    if (s < 0) { out.push(part(xf(join(block(1.9, 0.5, 1.1, { y0: 0.45 }), ...[-1, 1].flatMap((a) => [xf(loft([{ y: -0.05, r: 0.42 }, { y: 0.05, r: 0.42 }], { n: d ? 7 : 12 }), { p: [0, 0.42, a * 0.68], r: [Math.PI / 2, 0, 0] })]), tube([[0.9, 0.6, 0.3], [1.9, 0.35, 0.3]], [0.04], 4), tube([[0.9, 0.6, -0.3], [1.9, 0.35, -0.3]], [0.04], 4)), { p: [px - 0.2, low + 0.08, 0], r: [0, 0.2, 0] }), timber), part(join(...[[-0.6, 0], [0.1, 0.2], [-0.2, -0.28], [0.5, -0.1]].map(([x, z], i) => xf(loft([{ y: 0, r: 0.24 }, { y: 0.28, r: 0.3 }, { y: 0.52, r: 0.16 }, { y: 0.62, r: 0.2 }], { n: 7 }), { p: [px - 0.2 + x!, low + 1.0, z!], r: [0, 0, (i - 1.5) * 0.12] }))), { c: '#a4977c', v: 0.07, surf: 'cloth' })); }
    else out.push(part(join(...[[-0.75, -0.4, 0.52], [0.1, -0.35, 0.58], [0.8, -0.3, 0.46], [-0.4, 0.45, 0.5], [0.5, 0.4, 0.55]].map(([x, z, k], i) => xf(block(k!, k! * 0.9, k!, { y0: 0, tx: 0.86, tz: 0.86, bev: 0.05 }), { p: [px + x!, low + 0.08, z!], r: [0, i, 0] })), ...(d ? [] : [xf(block(0.5, 0.44, 0.5, { y0: 0, tx: 0.86, tz: 0.86, bev: 0.05 }), { p: [px, low + 0.58, 0], r: [0, 0.7, 0] })])), { c: '#6e6d6c', v: 0.06, top: 0.2, surf: 'stone' }));
  }
  // The sign of the house over the pivot, so that nobody asks who is holding the scales.
  out.push(part(xf(cloth({ w0: 1.7, w1: 1.6, len: 3.0, cols: 4, rows: 5, thick: 0.03, hem: (u) => 0.24 * Math.abs(Math.sin(u * 5)) }), { p: [0, y - 0.6, 0.62], r: [-0.12, 0, 0] }), { ...grey, sway: (_x, yy) => Math.max(0, y - 0.6 - yy) * 0.05 })); if (!d) out.push(part(xf(join(xf(block(0.5, 0.55, 0.03), { p: [0, 0, 0] }), ...[-0.2, -0.07, 0.07, 0.2].map((x, i) => xf(block(0.1, 0.52 + (i === 1 || i === 2 ? 0.1 : 0), 0.03), { p: [x, 0.5, 0], r: [0, 0, -x * 0.5] })), xf(block(0.11, 0.42, 0.03), { p: [-0.34, 0.08, 0], r: [0, 0, 0.8] })), { p: [0, y - 2.1, 0.84], r: [-0.12, 0, 0] }), { ...pale, c: '#dcd8cc' }));
  return out;
}
/** Sorted: chairs with chairs, bells with doors, shoes with shoes, sacks with sacks. A label on each, in a good hand. */
export function titheHeap(v: number, d: Detail): Prop {
  const r = mulberry32(v + 90), out: Prop = [], label = (h: number): Prop => (d ? [] : [part(tube([[1.5, -0.2, 1.1], [1.5, 1.25, 1.1]], [0.035], 4), timber), part(xf(block(0.5, 0.34, 0.03), { p: [1.5, 1.2, 1.14], r: [-0.1, 0.1, 0.04] }), { ...pale, c: '#d8d2c2' }), part(xf(block(0.34, 0.03, 0.035), { p: [1.5, 1.24 + h * 0, 1.15], r: [-0.1, 0.1, 0.04] }), { c: '#3a3230' })]);
  if (v === 0) {
    const chair = (p: V3, q: V3): Poly => xf(join(xf(block(0.46, 0.06, 0.44), { p: [0, 0.44, 0] }), ...[[-0.18, -0.17], [0.18, -0.17], [-0.18, 0.17], [0.18, 0.17]].map(([a, b]) => xf(block(0.055, b! < 0 ? 1.02 : 0.44, 0.055, { y0: 0 }), { p: [a!, 0, b!] })), xf(block(0.42, 0.2, 0.045), { p: [0, 0.88, -0.17] })), { p, r: q });
    out.push(part(join(...Array.from({ length: d ? 6 : 13 }, (_, i) => { const a = i * 2.4, t = i / 13, q = 1.15 * (1 - t); return chair([Math.sin(a) * q, t * 1.5 + 0.05, Math.cos(a) * q * 0.85], [(r() - 0.5) * 2.4, r() * 6, (r() - 0.5) * 1.6]); })), { ...timber, c: '#6a4e34' }));
  } else if (v === 1) {
    out.push(part(join(...Array.from({ length: 7 }, (_, i) => xf(join(block(0.95, 0.09, 2.0), ...(d ? [] : [xf(block(0.93, 0.12, 0.12), { p: [0, 0, 0.6] }), xf(block(0.93, 0.12, 0.12), { p: [0, 0, -0.6] })])), { p: [-0.55 + (r() - 0.5) * 0.2, 0.08 + i * 0.13, (r() - 0.5) * 0.2], r: [0, (r() - 0.5) * 0.3, (r() - 0.5) * 0.04] }))), { ...plank, c: '#6b4a38' }), part(join(...[[0.75, 0.3, 0.42], [1.05, -0.5, 0.34], [0.55, -0.35, 0.26], [0.9, 0.95, 0.24]].map(([x, z, k]) => xf(loft([{ y: 0, r: k! }, { y: k! * 0.3, r: k! * 0.82 }, { y: k! * 1.3, r: k! * 0.5 }, { y: k! * 1.55, r: k! * 0.12 }], { n: d ? 6 : 10 }), { p: [x!, 0, z!], r: [0.06, 0, x! * 0.1] }))), brass));
  } else if (v === 2) {
    out.push(part(xf(rock(r, 1.3, { detail: 1, cuts: 0, rough: 0.12, squash: [1.05, 0.62, 0.95] }), { p: [0, 0.2, 0] }), { c: '#4e4238', v: 0.12, surf: 'cloth' }), part(join(...Array.from({ length: d ? 10 : 44 }, () => { const a = r() * TAU, t = r(), q = 1.42 * Math.sqrt(1 - t * 0.9); return xf(join(loft([{ y: 0, rx: 0.06, rz: 0.15, z: 0.05 }, { y: 0.09, rx: 0.06, rz: 0.1 }, { y: 0.22 + r() * 0.12, r: 0.07 }], { n: 5 })), { p: [Math.sin(a) * q, 0.12 + t * 0.82, Math.cos(a) * q * 0.9], r: [(r() - 0.5) * 2.6, r() * 6, (r() - 0.5) * 2] }); })), { c: (f) => ['#3b2d22', '#5a4630', '#2b2624', '#6b2f2a'][Math.floor(f.g / 9) % 4]!, v: 0.1 }));
  } else out.push(part(join(...[[-0.8, 0, -0.5], [0, 0, -0.6], [0.8, 0, -0.45], [-0.45, 0, 0.35], [0.45, 0, 0.4], [-0.4, 0.62, -0.25], [0.42, 0.62, -0.2], [0, 1.15, -0.2]].map(([x, h, z], i) => xf(loft([{ y: 0, rx: 0.42, rz: 0.32 }, { y: 0.34, rx: 0.46, rz: 0.34 }, { y: 0.6, rx: 0.3, rz: 0.24 }, { y: 0.7, r: 0.1 }, { y: 0.78, r: 0.16 }], { n: d ? 6 : 9 }), { p: [x!, h!, z!], r: [0, i, (i % 3 - 1) * 0.1] }))), { c: (f) => (f.g % 3 ? '#a09173' : '#8b7c60'), v: 0.09, surf: 'cloth' }));
  return [...out, ...label(1)];
}
/** Where one is written down: three steps up, a desk one cannot see over, a roof for him and none for you. */
export function titheDesk(_v: number, d: Detail): Prop {
  const out: Prop = [part(join(xf(block(3.2, 0.7, 2.3, { y0: -0.2 }), { p: [0, 0, -0.3] }), ...[0, 1].map((i) => xf(block(0.9, 0.25, 0.3, { y0: i * 0.24 }), { p: [-2.0 + i * 0.28, 0, -0.6] })), xf(block(2.4, 1.05, 0.12, { y0: 0.5 }), { p: [0, 0, 0.7] }), xf(block(2.6, 0.1, 0.78), { p: [0, 1.56, 0.48], r: [0.14, 0, 0] }), ...[-1, 1].map((s) => xf(block(0.12, 1.05, 0.7, { y0: 0.5 }), { p: [s * 1.14, 0, 0.4] }))), plank), part(join(...[[-1.45, -1.3], [1.45, -1.3], [-1.45, 0.72], [1.45, 0.72]].map(([x, z]) => xf(block(0.13, z! < 0 ? 3.5 : 3.1, 0.13, { y0: 0.4 }), { p: [x!, 0, z!] }))), timber)];
  out.push(part(warp(xf(cloth({ w0: 3.3, w1: 3.3, len: 2.5, cols: 4, rows: 4, thick: 0.03 }), { r: [-1.37, 0, 0], p: [0, 3.95, -1.45] }), (x, y, z) => [x, y - 0.12 * Math.cos((x / 1.65) * 1.57), z]), grey), part(xf(cloth({ w0: 3.3, w1: 3.2, len: 0.45, cols: 6, rows: 1, thick: 0.02, hem: (u) => 0.16 * Math.abs(Math.sin(u * 9)) }), { p: [0, 3.5, 0.98] }), pale));
  if (!d) out.push(part(join(xf(block(0.8, 0.14, 0.52), { p: [0.1, 1.68, 0.5], r: [0.14, 0.05, 0] }), xf(block(0.5, 0.42, 0.34, { y0: 0 }), { p: [-0.85, 1.62, 0.42], r: [0, 0.3, 0] }), ...[0, 1, 2, 3].map((i) => xf(block(0.42, 0.11, 0.3), { p: [0.92, 1.68 + i * 0.12, 0.4], r: [0, i * 0.3, 0] }))), { c: (f) => (f.g % 3 ? '#4a2f2a' : '#cfc6b0'), v: 0.06 }), part(join(xf(loft([{ y: 0, r: 0.05 }, { y: 0.24, r: 0.04 }], { n: 6 }), { p: [-0.42, 1.66, 0.55] })), { c: PAL.cream }), part(xf(loft([{ y: 0, r: 0.03 }, { y: 0.13, r: 0.004 }], { n: 4 }), { p: [-0.42, 1.9, 0.55] }), { c: '#ffc860', glow: 1.3, v: 0, surf: 'none' }), part(xf(join(block(0.62, 0.62, 0.03), ...[-0.24, -0.08, 0.08, 0.24].map((x) => xf(block(0.12, 0.5, 0.03), { p: [x, 0.5, 0] }))), { p: [0, 0.95, 0.78] }), { ...pale, c: '#dcd8cc' }));
  return out;
}
/** So that people stand where they are told to: a rail on posts, polished by sleeves. */
export function queueRail(_v: number, d: Detail): Prop {
  return [part(join(...[-1.9, 0, 1.9].map((x) => xf(block(0.13, 1.35, 0.13, { y0: -0.3 }), { p: [x, 0, 0] })), xf(block(4.0, 0.1, 0.12), { p: [0, 1.0, 0] }), ...(d ? [] : [rope([[-1.9, 0.6, 0], [-0.95, 0.46, 0.03], [0, 0.6, 0], [0.95, 0.46, -0.03], [1.9, 0.6, 0]], 0.03)])), { ...plank, c: '#6f5a40' })];
}
/** Boards over the mud. Whoever steps off them pays for the boots as well. */
export function duckboard(v: number, d: Detail): Prop {
  const r = mulberry32(v + 44); return [part(join(...Array.from({ length: d ? 4 : 9 }, (_, i) => xf(block(d ? 0.9 : 0.4, 0.07, 1.25 + r() * 0.12), { p: [-1.8 + (i + 0.5) * (3.6 / (d ? 4 : 9)), 0.1 + r() * 0.02, (r() - 0.5) * 0.08], r: [(r() - 0.5) * 0.04, (r() - 0.5) * 0.08, 0] })), ...[-0.45, 0.45].map((z) => xf(block(3.6, 0.1, 0.12), { p: [0, 0.03, z] }))), { ...plank, c: '#5f4e3a' })];
}
/** What the last ones who came out of Sowhollow put up behind them: two gateposts, a beam, and on it the head of the first one they got. It was the smallest. */
export function skullGate(_v: number, d: Detail): Prop {
  const r = mulberry32(77), out: Prop = [part(join(tube([[-2.5, -0.5, 0], [-2.42, 2.4, 0.08], [-2.55, 4.5, 0]], [0.26, 0.22, 0.12], d ? 5 : 8), tube([[2.5, -0.5, 0], [2.6, 2.2, -0.08], [2.44, 4.2, 0.05]], [0.27, 0.22, 0.13], d ? 5 : 8), tube([[-3.3, 3.55, 0], [0, 3.72, 0.04], [3.4, 3.4, 0]], [0.15, 0.18, 0.13], d ? 5 : 7)), bark)];
  // The skull, as broad as a door: brow, snout, and four tusks that are worth a reward in town.
  out.push(part(join(xf(rock(r, 0.62, { detail: d ? 0 : 1, cuts: 3, squash: [1.05, 0.78, 0.9] }), { p: [0, 3.95, 0.3] }), xf(rock(r, 0.42, { detail: d ? 0 : 1, cuts: 2, squash: [0.8, 0.72, 1.7] }), { p: [0, 3.55, 0.95], r: [0.35, 0, 0] }), ...[-1, 1].flatMap((s) => [tube([[s * 0.3, 3.35, 1.35], [s * 0.72, 3.45, 1.6], [s * 0.86, 3.95, 1.55]], [0.1, 0.075, 0.012], 5), tube([[s * 0.24, 3.3, 1.0], [s * 0.5, 3.3, 1.2], [s * 0.6, 3.6, 1.2]], [0.07, 0.05, 0.01], 5), xf(rock(r, 0.16, { detail: 0, cuts: 0, squash: [0.6, 1.4, 0.5] }), { p: [s * 0.5, 4.42, 0.2], r: [0, 0, s * -0.5] })])), bone), part(join(...[-1, 1].map((s) => xf(rock(r, 0.13, { detail: 0, cuts: 0, squash: [1, 0.8, 0.5] }), { p: [s * 0.27, 3.98, 0.86] }))), { c: '#1d1712', v: 0, surf: 'none' }));
  if (!d) out.push(part(join(...[[-1.5, 1.5, 0.12, 0.3], [-1.7, 1.05, 0.12, -0.12]].map(([x, y, z, a]) => xf(block(1.7, 0.26, 0.05), { p: [x!, y!, z!], r: [0, 0, a!] }))), { c: '#7a6a52', v: 0.08, surf: 'timber' }), part(join(...[-1, 1].map((s) => rope([[s * 2.44, 4.0, 0.05], [s * 1.4, 3.1, 0.2], [s * 0.45, 3.7, 0.3]], 0.03))), { c: '#8a7852', v: 0.05, surf: 'none' }), part(join(...Array.from({ length: 5 }, (_, i) => xf(cloth({ w0: 0.1, w1: 0.07, len: 0.5 + r() * 0.5, cols: 1, rows: 2, thick: 0.01 }), { p: [-2.4 + i * 1.2, 3.56, 0.17], r: [0.05, 0, (r() - 0.5) * 0.2] }))), { c: '#7d2a26', v: 0.08, surf: 'cloth', sway: (_x, y) => Math.max(0, 3.5 - y) * 0.1 }));
  return out;
}
