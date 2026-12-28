import { block, cloth, join, loft, tube, xf, type Paint, type Poly, type V3 } from '../../../materials/geo/index.ts';
import { skin, type Detail } from '../../kit/carpentry.ts';
import { archStones, pointed, wall } from '../../kit/places/masonry.ts';
import { part, type Prop } from '../../kit/prop.ts';
import { dice, TAU, type Piece } from './common.ts';

/** What there is once and nowhere else: the way in with its window, the barrel somebody lived in, a coat everybody greets, a chair worn on one side. */
const Q = Math.PI / 2;
const oak: Paint = { c: (f) => (f.g % 5 === 0 ? '#6b573f' : f.g % 3 ? '#4c3d2d' : '#57462f'), v: 0.09, top: 0.16, surf: 'timber' }, dark: Paint = { c: (f) => (f.g % 3 ? '#33291f' : '#3e3226'), v: 0.1, top: 0.05, surf: 'timber' };
const iron: Paint = { c: (f) => (f.g % 3 ? '#4b4d4c' : '#3a3c3c'), v: 0.08, top: 0.22, surf: 'metal' }, brass: Paint = { c: (f) => (f.g % 3 ? '#8f7440' : '#6f5a34'), v: 0.12, top: 0.3, surf: 'metal' }, wax: Paint = { c: '#d3c8a6', v: 0.04, top: 0.1, surf: 'plaster' }, flame: Paint = { c: '#ffd58c', glow: 1, v: 0, top: 0, surf: 'none' };
const stone: Paint = { c: (f) => ['#6d6859', '#5d594c', '#777162', '#544f44'][f.g % 4]!, v: 0.07, top: 0.08, surf: 'brick' }, trim: Paint = { c: (f) => (f.g % 4 === 1 ? '#a39a85' : '#8f8672'), v: 0.06, top: 0.14, surf: 'stone' };

// ── The Porter's Lodge ──
/** Its corners, as the ground has them (shared/dungeons/abbey/layout.ts), round the middle at 84/131. */
const LODGE: readonly (readonly [number, number])[] = [[-4.4, -5], [5.5, -3.8], [4.4, 5], [-5.5, 3.8]];
/** Boards and beams overhead, low enough to touch; and on the wall a hook and a key for everybody who has ever slept here. */
function lodgeTop(_v: number, d: Detail): Prop {
  const H = 3.05, wood: Poly[] = [], q = dice(301), out: Prop = [], at = (u: number, v: number): V3 => { const [a, b, c, e] = LODGE as [readonly [number, number], readonly [number, number], readonly [number, number], readonly [number, number]]; return [(a[0] * (1 - u) + b[0] * u) * (1 - v) + (e[0] * (1 - u) + c[0] * u) * v, 0, (a[1] * (1 - u) + b[1] * u) * (1 - v) + (e[1] * (1 - u) + c[1] * u) * v]; };
  out.push(part(skin(d ? 2 : 14, 1, (i, j) => { const p = at(-0.08 + (i / (d ? 2 : 14)) * 1.16, j ? 1.08 : -0.08); return [p[0], H + 0.26, p[2]]; }, 20), dark));
  for (let i = 0; i < 6; i++) { const u = 0.06 + (i / 5) * 0.88, a = at(u, -0.06), b = at(u, 1.06), sag = 0.05 + q() * 0.05; wood.push(tube([[a[0], H + 0.1, a[2]], [(a[0] + b[0]) / 2, H + 0.1 - sag, (a[2] + b[2]) / 2], [b[0], H + 0.1, b[2]]], [0.15], 4)); }
  { const a = at(-0.06, 0.52), b = at(1.06, 0.52); wood.push(tube([[a[0], H - 0.12, a[2]], [0, H - 0.2, 0.2], [b[0], H - 0.12, b[2]]], [0.2], 4)); } out.push(part(join(...wood), oak)); if (d) return out;
  // Herbs, onions, a string of eels: whoever sat here cooked for himself.
  for (const [x, z, n, c] of [[-1.6, -1.8, 5, '#6d6a45'], [1.9, -1.2, 4, '#8a6a3c'], [-2.6, 1.6, 6, '#56604a']] as const) out.push(part(join(...Array.from({ length: n }, (_, i) => xf(loft([{ y: 0, r: 0.02 }, { y: -0.2, r: 0.055 }, { y: -0.42, r: 0.03 }], { n: 5 }), { p: [x + i * 0.12, H - 0.06 - 0.05 * (i % 2), z], r: [0, 0, (q() - 0.5) * 0.3] }))), { c, v: 0.12, top: 0.1, surf: 'cloth', sway: (_x, y) => Math.max(0, H - y) * 0.06 }));
  return out;
}
/** Forty hooks, forty keys. Nobody has given one back, and nobody has asked for one. */
function keys(_v: number, d: Detail): Prop {
  const q = dice(302), out: Prop = [part(join(block(3.4, 1.7, 0.07, { bev: d ? 0 : 0.015 }), xf(block(3.6, 0.09, 0.16, { bev: 0 }), { p: [0, 0.9, 0.03] })), oak)]; if (d) return out;
  const hooks: Poly[] = [], bows: Poly[] = []; for (let r = 0; r < 4; r++) for (let i = 0; i < 10; i++) { const x = -1.53 + i * 0.34, y = 0.66 - r * 0.4, a = (q() - 0.5) * 0.16; hooks.push(xf(block(0.02, 0.02, 0.08, { bev: 0 }), { p: [x, y, 0.07] }), xf(block(0.022, 0.2, 0.016, { bev: 0 }), { p: [x + a * 0.16, y - 0.17, 0.08], r: [0, 0, a] }), xf(block(0.06, 0.03, 0.014, { bev: 0 }), { p: [x + a * 0.25 + 0.025, y - 0.25, 0.08], r: [0, 0, a] })); bows.push(xf(tube(Array.from({ length: 7 }, (_, k): V3 => [Math.sin((k / 6) * TAU) * 0.036, Math.cos((k / 6) * TAU) * 0.036, 0]), [0.009], 3), { p: [x, y - 0.045, 0.08] })); }
  out.push(part(join(...hooks), iron), part(join(...bows), brass)); return out;
}
/** Where he sat: a chair with a blanket, drawn up to the fire, a mug, his other shoes. */
function porterChair(_v: number, d: Detail): Prop {
  const out: Prop = [part(join(xf(block(0.62, 0.07, 0.56, { bev: 0.012 }), { p: [0, 0.46, 0] }), ...[-1, 1].flatMap((s) => [xf(block(0.07, 1.25, 0.07, { y0: 0, bev: 0 }), { p: [s * 0.27, 0, -0.25], r: [-0.08, 0, 0] }), xf(block(0.07, 0.72, 0.07, { y0: 0, bev: 0 }), { p: [s * 0.27, 0, 0.23] }), xf(block(0.06, 0.05, 0.5, { bev: 0 }), { p: [s * 0.27, 0.72, 0] })]), ...[0.72, 0.92, 1.12].map((y) => xf(block(0.5, 0.09, 0.035, { bev: 0 }), { p: [0, y, -0.29 - (y - 0.6) * 0.08] }))), oak)]; if (d) return out;
  out.push(part(skin(7, 6, (i, j) => { const u = i / 7 - 0.5, t = j / 6; return [u * 0.66 + 0.03 * Math.sin(j), t < 0.45 ? 1.22 - t * 1.5 : 0.52 - Math.max(0, t - 0.8) * 1.4, (t < 0.45 ? -0.24 + t * 0.1 : -0.2 + (t - 0.45) * 1.05) + 0.02 * Math.sin(i * 1.7)]; }, 60, true), { c: (f) => (Math.floor(f.g / 14) % 2 ? '#7a4a3a' : '#8a7a58'), v: 0.08, top: 0.12, surf: 'cloth' }));
  out.push(part(join(...[-0.12, 0.1].map((x, i) => xf(loft([{ y: 0, rx: 0.05, rz: 0.15, z: 0.04 }, { y: 0.06, rx: 0.048, rz: 0.12, z: 0.03 }, { y: 0.12, rx: 0.045, rz: 0.06, z: -0.04 }], { n: 7 }), { p: [0.62 + x, 0, 0.3], r: [0, i ? 0.3 : -0.1, 0] }))), { c: '#4a382a', v: 0.08, top: 0.2, surf: 'cloth' })); return out;
}

// ── The Fourteen Steps ──
const STAIR: readonly V3[] = [[88.6, 54, 131.5], [94, 52.3, 131], [100.2, 49.9, 130.3], [101.6, 49.3, 129.2], [102.1, 48.4, 127], [103, 45.4, 118.6], [102.7, 45, 117], [98.6, 42.1, 110], [97.4, 41.6, 108.8], [87.4, 39.3, 104.6], [81.4, 38.3, 101.6]];
/** A low vault over all of the stair, block by block, leaning after the steps. In the world's metres. */
function stairVault(_v: number, d: Detail): Prop {
  const line: { p: V3; nx: number; nz: number }[] = [], q = dice(303); for (let i = 0; i + 1 < STAIR.length; i++) { const a = STAIR[i]!, b = STAIR[i + 1]!, l = Math.hypot(b[0] - a[0], b[2] - a[2]), n = Math.max(1, Math.round(l / (d ? 4 : 1.1))); for (let k = 0; k < n + (i + 2 === STAIR.length ? 1 : 0); k++) { const t = k / n; line.push({ p: [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t], nx: -(b[2] - a[2]) / l, nz: (b[0] - a[0]) / l }); } }
  for (let turn = 0; turn < 2; turn++) { const was = line.map((c) => [c.nx, c.nz] as const); line.forEach((c, k) => { const a = was[Math.max(0, k - 1)]!, b = was[Math.min(line.length - 1, k + 1)]!, x = a[0] + was[k]![0] * 2 + b[0], z = a[1] + was[k]![1] * 2 + b[1], l = Math.hypot(x, z) || 1; c.nx = x / l; c.nz = z / l; }); }
  const M = d ? 6 : 10, R = 2.05, at = (k: number, j: number): V3 => { const c = line[k]!, a = Math.PI * (j / M), s = Math.cos(a) * R, up = 2.25 + Math.sin(a) * 1.55 + (d ? 0 : 0.04 * Math.sin(k * 2.3 + j * 1.9)); return [c.p[0] + c.nx * s, c.p[1] + up, c.p[2] + c.nz * s]; };
  const out: Prop = [part(skin(line.length - 1, M, at, 24, true), stone)]; if (d) return out;
  // Every few metres a rib; where the water stood somebody has scratched a line and a day, and under it another.
  const ribs: Poly[] = []; for (let k = 2; k < line.length - 1; k += 4) ribs.push(tube(Array.from({ length: 9 }, (_, j) => { const p = at(k, (j / 8) * M), c = line[k]!; return [p[0] - (p[0] - c.p[0]) * 0.05, p[1] - 0.07, p[2] - (p[2] - c.p[2]) * 0.05] as V3; }), [0.14], 5)); out.push(part(join(...ribs), trim));
  const marks: Poly[] = []; for (const k of [4, 6, 8, 9, 11, 13]) { const c = line[Math.min(line.length - 1, k)]!; if (Math.hypot(c.p[0] + c.nx * 1.63 - 102.75, c.p[2] + c.nz * 1.63 - 130.2) < 1.7) continue; const yaw = Math.atan2(-c.nx, -c.nz); marks.push(xf(block(0.9 + q() * 0.5, 0.022, 0.012, { bev: 0 }), { p: [c.p[0] + c.nx * 1.63, c.p[1] + 1.15 + q() * 0.3, c.p[2] + c.nz * 1.63], r: [0, yaw, (q() - 0.5) * 0.06] }), ...Array.from({ length: 4 }, (_, i) => xf(block(0.02, 0.14, 0.012, { bev: 0 }), { p: [c.p[0] + c.nx * 1.63 + Math.cos(yaw) * (i * 0.07 - 0.1), c.p[1] + 1.36, c.p[2] + c.nz * 1.63 - Math.sin(yaw) * (i * 0.07 - 0.1)], r: [0, yaw, (q() - 0.5) * 0.2] }))); } out.push(part(join(...marks), { c: '#c9c2ac', v: 0.03, top: 0, surf: 'none' }));
  // Tallow ends in the corner of every other step.
  const ends: Poly[] = [], lit: Poly[] = []; for (let k = 1; k < line.length; k += 3) { const c = line[k]!, s = k % 2 ? 1.42 : -1.42, h = 0.07 + q() * 0.14; ends.push(xf(block(0.075, h, 0.075, { y0: -0.02, bev: 0 }), { p: [c.p[0] + c.nx * s, c.p[1] + 0.08, c.p[2] + c.nz * s] })); if (k % 2 === 1) lit.push(xf(block(0.045, 0.12, 0.045, { y0: h - 0.02, bev: 0, tx: 0.2, tz: 0.2 }), { p: [c.p[0] + c.nx * s, c.p[1] + 0.08, c.p[2] + c.nz * s] })); } out.push(part(join(...ends), wax), part(join(...lit), flame)); return out;
}
/** Two more that climb through the rock: up into the kitchen's fireplace, and out behind the toll. Bare stone, a rib every few metres. */
const UP_TO_KITCHEN: readonly V3[] = [[-97, 6, -50], [-97.4, 6, -48.6], [-99, 0, -38], [-95.2, -8, -26.2]], UP_TO_TOLL: readonly V3[] = [[-90.4, -10, 19.8], [-86, -4.6, 30], [-91.4, 1.4, 41], [-91, 3, 43.6]];
/** `top`: no higher than that, whatever the steps do: over it the ground begins. */
function wayVault(way: readonly V3[], R: number, d: Detail, top: number): Prop {
  const line: { p: [number, number, number]; nx: number; nz: number }[] = []; for (let i = 0; i + 1 < way.length; i++) { const a = way[i]!, b = way[i + 1]!, l = Math.hypot(b[0] - a[0], b[2] - a[2]), n = Math.max(1, Math.round(l / (d ? 3 : 1))); for (let k = 0; k < n + (i + 2 === way.length ? 1 : 0); k++) { const t = k / n; line.push({ p: [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t], nx: -(b[2] - a[2]) / l, nz: (b[0] - a[0]) / l }); } }
  for (let turn = 0; turn < 3; turn++) { const was = line.map((c) => [c.nx, c.nz, c.p[1]] as const); line.forEach((c, k) => { const a = was[Math.max(0, k - 1)]!, b = was[Math.min(line.length - 1, k + 1)]!, x = a[0] + was[k]![0] * 2 + b[0], z = a[1] + was[k]![1] * 2 + b[1], l = Math.hypot(x, z) || 1; c.nx = x / l; c.nz = z / l; c.p[1] = (a[2] + was[k]![2] * 2 + b[2]) / 4; }); }
  const M = d ? 6 : 10, at = (k: number, j: number, r = R): V3 => { const c = line[k]!, a = Math.PI * (j / M), s = Math.cos(a) * r, high = Math.min(6.2, top - c.p[1]), up = high - 2.05 + Math.sin(a) * (2.05 + r - R) + (d ? 0 : 0.05 * Math.sin(k * 2.3 + j * 1.9)); return [c.p[0] + c.nx * s, c.p[1] + up, c.p[2] + c.nz * s]; };
  const out: Prop = [part(skin(line.length - 1, M, at, 24, true), stone)]; if (d) return out;
  const ribs: Poly[] = []; for (let k = 1; k < line.length - 1; k += 5) ribs.push(tube(Array.from({ length: 11 }, (_, j) => at(k, (j / 10) * M, R - 0.09)), [0.17], 5)); out.push(part(join(...ribs), trim)); return out;
}
/** The window at the second corner. Behind it is the river. And something hangs there, upright, with a plate at its feet, and turns a little. */
function stairWindow(_v: number, d: Detail): Prop {
  const w = 1.7, sill = 0.7, spring = 2, deep = 0.75, out: Prop = [];
  out.push(part(xf(wall(-w * 0.95, w * 0.95, d ? 3 : 8, () => sill - 0.35, () => spring + 1.9, -deep - 0.03, -deep), {}), { c: (f) => ['#6fb7a8', '#5ba394', '#83c9b8'][f.g % 3]!, glow: 0.92, v: 0.04, top: 0, surf: 'none' }));
  out.push(part(xf(loft([{ y: 0, rx: 0.12, rz: 0.1 }, { y: 0.55, rx: 0.17, rz: 0.13 }, { y: 0.98, rx: 0.25, rz: 0.15 }, { y: 1.2, rx: 0.25, rz: 0.14 }, { y: 1.31, rx: 0.12, rz: 0.1 }, { y: 1.47, rx: 0.11, rz: 0.11 }, { y: 1.57, r: 0.03 }], { n: d ? 6 : 10 }), { p: [0.22, sill + 0.34, -deep + 0.05], s: [1, 1, 0.12], r: [0, 0, 0.06] }), { c: '#1d3a38', v: 0, top: 0, surf: 'none' }), part(xf(block(0.3, 0.05, 0.03, { bev: 0 }), { p: [0.24, sill + 0.28, -deep + 0.06], r: [0, 0, 0.06] }), { c: '#9fb7ae', v: 0, top: 0, surf: 'none' }));
  if (d) return out; const bars: Poly[] = [xf(block(0.05, 3.2, 0.05, { y0: sill, bev: 0 }), { p: [0, 0, -deep + 0.08] }), ...[1.25, 1.85, 2.45].map((y) => xf(block(w, 0.045, 0.045, { bev: 0 }), { p: [0, y, -deep + 0.08] }))]; out.push(part(join(...bars), iron));
  out.push(part(join(...archStones(w, spring, 0.03, 0.26, 0.34, 7), ...[-1, 1].map((s) => xf(block(0.26, spring - sill, 0.34, { y0: sill, bev: 0.03 }), { p: [s * (w / 2 + 0.13), 0, 0.03] })), xf(block(w + 0.8, 0.2, 0.5, { bev: 0.03 }), { p: [0, sill - 0.1, 0.08] })), trim)); return out;
}

// ── The Great Cellar ──
/** The Great Tun, a barrel as big as a house. One stave is out, a lamp burns inside, and there is a table in it, laid for one. */
function greatTun(_v: number, d: Detail): Prop {
  const n = d ? 14 : 34, R = 3.7, L = 4.4, wood: Poly[] = [], hoops: Poly[] = [], rad = (x: number): number => R * (0.86 + 0.14 * Math.cos((x / L) * 1.25)), cy = 3.75;
  const gapA = Q * 0.86, half = 0.17; // where the stave is missing, low in the side one comes from
  for (let i = 0; i < n; i++) { const a0 = (i / n) * TAU, a1 = ((i + 1) / n) * TAU, mid = (a0 + a1) / 2; for (const [r0, flip] of [[0, false], [-0.16, true]] as const) wood.push(skin(d ? 3 : 8, 1, (k, j) => { const x = -L + (2 * L * k) / (d ? 3 : 8), a = j ? a1 - (d ? 0 : 0.008) : a0 + (d ? 0 : 0.008), r = rad(x) + r0; return [x, cy + Math.cos(a) * r, Math.sin(a) * r]; }, 30, flip)); void mid; }
  const head = (x: number, side: 1 | -1): Poly => { const boards = d ? 3 : 9; return join(...Array.from({ length: boards }, (_, i) => { const z0 = -1 + (2 * i) / boards, z1 = -1 + (2 * (i + 1)) / boards, r = rad(L) - 0.05, y = (z: number): number => Math.sqrt(Math.max(0, 1 - z * z)) * r; if (side > 0 && Math.abs((z0 + z1) / 2 - 0.12) < half * 1.4) return skin(1, 1, (u, v) => [x, v ? cy + y(u ? z1 : z0) : cy + 0.35, (u ? z1 : z0) * r], 30, side < 0); return skin(1, 1, (u, v) => [x, cy + (v ? 1 : -1) * y(u ? z1 : z0), (u ? z1 : z0) * r], 30, side < 0); })); };
  wood.push(head(L - 0.12, 1), head(L - 0.3, -1), head(-L + 0.12, -1)); for (const x of [-L + 0.25, -L * 0.62, -L * 0.24, L * 0.24, L * 0.62, L - 0.25]) hoops.push(tube(Array.from({ length: n + 1 }, (_, i): V3 => { const a = (i / n) * TAU, r = rad(x) + 0.04; return [x, cy + Math.cos(a) * r, Math.sin(a) * r]; }), [0.09], 4));
  const out: Prop = [part(join(...wood), { c: (f) => ['#6b4e33', '#5a4029', '#775a3c', '#4d3723'][f.g % 4]!, v: 0.08, top: 0.14, surf: 'timber' }), part(join(...hoops), iron), part(join(...[-L * 0.62, L * 0.62].flatMap((x) => [-1, 1].map((s) => xf(block(0.7, 1.7, 1.5, { y0: -0.1, bev: d ? 0 : 0.05, tz: 0.7 }), { p: [x, 0, s * 2] })))), oak)];
  if (d) return out;
  // The table inside, as one sees it through the gap; and the stave leans beside it like a door.
  const y0 = cy - R + 0.75; out.push(part(join(xf(block(1.1, 0.07, 0.8, { bev: 0.01 }), { p: [2.5, y0 + 0.82, 0.35] }), ...[-1, 1].map((s) => xf(block(0.08, 0.8, 0.6, { y0, bev: 0 }), { p: [2.5 + s * 0.4, 0, 0.35] })), xf(block(0.5, 0.06, 0.5, { bev: 0 }), { p: [1.5, y0 + 0.46, 0.35] }), xf(block(0.06, 1, 0.5, { y0: y0 + 0.4, bev: 0 }), { p: [1.25, 0, 0.35] }), xf(block(2 * L * 0.8, 0.08, 2.6, { bev: 0 }), { p: [0, y0 - 0.04, 0] }), xf(block(0.12, 3.3, 0.95, { y0: 0, bev: 0.02 }), { p: [L + 0.5, 0, 2.2], r: [0.05, 0, 0.16] })), oak));
  out.push(part(join(xf(loft([{ y: 0, r: 0.07 }, { y: 0.02, r: 0.19 }, { y: 0.035, r: 0.2 }], { n: 11 }), { p: [2.55, y0 + 0.86, 0.35] }), xf(loft([{ y: 0, r: 0.05 }, { y: 0.14, r: 0.055 }], { n: 8 }), { p: [2.8, y0 + 0.86, 0.08] })), { c: '#a9a08c', v: 0.04, top: 0.16, surf: 'plaster' }), part(xf(block(0.08, 0.26, 0.08, { bev: 0 }), { p: [2.25, y0 + 0.98, 0.6] }), wax), part(xf(block(0.05, 0.13, 0.05, { bev: 0, tx: 0.2, tz: 0.2 }), { p: [2.25, y0 + 1.17, 0.6] }), flame)); return out;
}

/** Casks in a frame, four side by side and three high. */
function stack(v: number, d: Detail): Prop {
  const q = dice(v + 820), wood: Poly[] = [], hoops: Poly[] = [], heads: Poly[] = [], frame: Poly[] = [], R = 0.52, n = d ? 6 : 10;
  for (let y = 0; y < 3; y++) for (let i = 0; i < 4; i++) {
    if (v === 1 && y === 2 && i === 3) continue; const x = -1.62 + i * 1.08, cy = 0.56 + y * 1.08, lie = (p: Poly): Poly => xf(p, { r: [Q, 0, 0], p: [x, cy, 0] });
    wood.push(lie(loft([{ y: -1.1, r: R * 0.82 }, { y: -0.55, r: R }, { y: 0, r: R * 0.84 }, { y: 0.55, r: R }, { y: 1.1, r: R * 0.82 }], { n }))); heads.push(xf(loft([{ y: 0, r: R * 0.76 }, { y: 0.01, r: 0.02 }], { n }), { r: [Q, 0, q() * 3], p: [x, cy, 1.09] })); if (d) continue;
    for (const h of [1.02, 0.76, 0.34]) hoops.push(lie(tube(Array.from({ length: n + 1 }, (_, k): V3 => { const a = (k / n) * TAU, r = R * (h > 0.9 ? 0.85 : 0.97); return [Math.sin(a) * r, h, Math.cos(a) * r]; }), [0.022], 3))); if (q() > 0.6) heads.push(xf(block(0.05, 0.14, 0.05, { bev: 0 }), { p: [x + 0.1, cy - 0.24, 1.16] }));
  }
  for (const x of [-2.16, -1.08, 0, 1.08, 2.16]) for (const z of [-0.9, 0.95]) frame.push(xf(block(0.1, 3.45, 0.12, { y0: -0.05, bev: 0 }), { p: [x, 0, z] })); for (let y = 0; y < 4; y++) for (const z of [-0.9, 0.95]) frame.push(xf(block(4.5, 0.1, 0.12, { bev: 0 }), { p: [0, 0.03 + y * 1.08, z] }));
  return [part(join(...wood), { c: (f) => ['#6b4e33', '#5a4029', '#775a3c'][f.g % 3]!, v: 0.1, top: 0.14, surf: 'timber' }), part(join(...heads), { c: (f) => (f.g % 4 ? '#6f5438' : '#806244'), v: 0.12, top: 0.1, surf: 'timber' }), ...(hoops.length ? [part(join(...hoops), iron)] : []), part(join(...frame), dark)];
}

// ── The Chandler's Loft ──
/** A narrow house with a tall roof behind Tallow Lane. Its loft has a door over the drop, a hoist, and a window in which it is day. */
function chandler(_v: number, d: Detail): Prop {
  const w = 3.5, l = 4.5, y0 = 7.55, rise = 5.4, out: Prop = [], wood: Poly[] = [], q = dice(840), plaster: Paint = { c: '#8f836c', v: 0.05, top: 0.05, fade: [0, 2.6, 0.5], surf: 'plaster' };
  out.push(part(block(w * 2, y0, l * 2, { y0: -1.5, bev: 0 }), plaster)); for (const x of [-w, w]) for (const z of [-l, l]) wood.push(xf(block(0.28, y0 + 0.1, 0.28, { y0: 0, bev: 0 }), { p: [x, 0, z] })); for (const y of [2.9, y0]) { for (const z of [-l, l]) wood.push(xf(block(w * 2 + 0.3, 0.22, 0.24, { bev: 0 }), { p: [0, y, z] })); for (const x of [-w, w]) wood.push(xf(block(0.24, 0.22, l * 2 + 0.3, { bev: 0 }), { p: [x, y, 0] })); }
  // The gables: the one to the lane is shut, the one to the terraces has the loading door in it.
  const slope = (x: number): number => y0 + rise * (1 - Math.abs(x) / w), n = d ? 6 : 16; out.push(part(xf(wall(-w, w, n, () => y0, slope, -0.12, 0.12), { p: [0, 0, -l] }), plaster), part(join(xf(wall(-w, -0.95, n, () => y0, slope, -0.12, 0.12), { p: [0, 0, l] }), xf(wall(0.95, w, n, () => y0, slope, -0.12, 0.12), { p: [0, 0, l] }), xf(wall(-0.95, 0.95, n, () => y0 + 2.2, slope, -0.12, 0.12), { p: [0, 0, l] })), plaster));
  const roof = (s: number, up: number, flip: boolean): Poly => skin(d ? 1 : 8, d ? 1 : 9, (i, j) => { const t = j / (d ? 1 : 9), z = -l - 0.45 + ((l * 2 + 0.9) * i) / (d ? 1 : 8); return [s * (w + 0.35) * (1 - t), y0 - 0.5 + (rise + 0.55) * t + up + (d ? 0 : 0.03 * ((i + j) % 2)), z]; }, 20, flip);
  out.push(part(join(roof(1, 0.18, false), roof(-1, 0.18, true)), { c: (f) => (f.g % 4 ? '#434a4f' : '#4d5254'), v: 0.09, top: 0.1, surf: 'slate' }), part(join(roof(1, 0, true), roof(-1, 0, false)), dark));
  // Day in a window, over the door and over the lane. Nobody has explained it.
  const day: Poly[] = []; for (const [z, s] of [[l, 1], [-l, -1]] as const) for (const e of [-1, 1]) day.push(xf(block(0.72, 0.95, 0.05, { bev: 0 }), { p: [0, y0 + 3.15, z + s * e * 0.13] })); out.push(part(join(...day), { c: '#eef4ee', glow: 1, v: 0, top: 0, surf: 'none' }));
  for (const z of [l + 0.17, -l - 0.17]) wood.push(xf(block(0.05, 0.95, 0.05, { bev: 0 }), { p: [0, y0 + 3.15, z] }), xf(block(0.72, 0.05, 0.05, { bev: 0 }), { p: [0, y0 + 3.15, z] })); wood.push(xf(block(0.2, 0.22, 3, { bev: 0 }), { p: [0, y0 + 4.2, l + 0.9] }), xf(block(2.2, 0.12, 1.6, { bev: 0 }), { p: [0, y0 - 0.02, l + 0.75] })); for (const s of [-1, 1]) wood.push(xf(block(0.12, 1.7, 0.12, { bev: 0 }), { p: [s * 0.9, y0 - 0.7, l + 0.65], r: [-0.85, 0, 0] }));
  for (const [x, z] of [[-1.8, -l], [1.9, -l], [-w, 1], [w, -1.4]] as const) for (const y of [1.7, 5]) { if (d && y < 3) continue; const side = Math.abs(x) === w; out.push(part(xf(block(0.72, 0.82, 0.06, { bev: 0 }), { p: [x + (side ? Math.sign(x) * 0.03 : 0), y, z - (side ? 0 : 0.03)], r: [0, side ? Q : 0, 0] }), { c: '#ffb650', glow: 1, v: 0.04, top: 0, surf: 'none' })); }
  wood.push(xf(block(1.1, 2.1, 0.1, { y0: 0, bev: 0 }), { p: [0, 0, -l - 0.03] })); out.push(part(join(...wood), dark)); if (d) return out;
  // A thousand candles nobody came to fetch: in bundles from every rafter, in crates, in rows on both sides.
  const wicks: Poly[] = [], many: Poly[] = []; for (let i = 0; i < 9; i++) { const z = -l + 0.7 + i * 0.95; for (const x of [-1.15, 1.15, 0]) { const h = slope(Math.abs(x) + 0.35) - 0.3; for (let k = 0; k < 7; k++) many.push(xf(loft([{ y: 0, r: 0.012 }, { y: -0.05, r: 0.022 }, { y: -0.5 - q() * 0.12, r: 0.03 }, { y: -0.64, r: 0.028 }], { n: 5 }), { p: [x + (k - 3) * 0.075, h - 0.12 * (k % 2), z] })); wicks.push(xf(block(0.62, 0.035, 0.035, { bev: 0 }), { p: [x, h + 0.02, z] })); } }
  for (const s of [-1, 1]) for (let r = 0; r < 2; r++) { wicks.push(xf(block(0.34, 0.05, 6.4, { bev: 0 }), { p: [s * (2.12 - r * 0.1), y0 + 0.5 + r * 0.55, -0.6] })); for (let k = 0; k < 26; k++) many.push(xf(block(0.05, 0.2 + q() * 0.12, 0.05, { y0: 0, bev: 0 }), { p: [s * (2.12 - r * 0.1) + (q() - 0.5) * 0.2, y0 + 0.52 + r * 0.55, -3.6 + k * 0.235] })); }
  out.push(part(join(...many), wax), part(join(...wicks), oak)); return out;
}

// ── Once each ──
/** A scarecrow. The coat is better than anybody's in the valley, and whoever comes by greets it. */
function scarecrow(_v: number, d: Detail): Prop {
  const out: Prop = [part(join(xf(block(0.1, 2.3, 0.1, { y0: -0.3, bev: 0 }), {}), xf(block(1.7, 0.08, 0.08, { bev: 0 }), { p: [0, 1.5, 0], r: [0, 0, 0.05] })), oak), part(xf(loft([{ y: 0, r: 0.1 }, { y: 0.1, r: 0.15 }, { y: 0.26, r: 0.14 }, { y: 0.33, r: 0.05 }], { n: d ? 6 : 10 }), { p: [0, 1.66, 0] }), { c: '#9a8a62', v: 0.08, top: 0.1, surf: 'cloth' })];
  out.push(part(join(loft([{ y: 0.45, rx: 0.42, rz: 0.3 }, { y: 0.95, rx: 0.32, rz: 0.22 }, { y: 1.35, rx: 0.34, rz: 0.2 }, { y: 1.58, rx: 0.2, rz: 0.13 }], { n: d ? 7 : 14, arc: [0.16, TAU - 0.16], thick: 0.03 }), ...[-1, 1].map((s) => tube([[s * 0.2, 1.52, 0], [s * 0.52, 1.51 + s * 0.02, 0], [s * 0.78, 1.5 + s * 0.04, 0]], [0.12, 0.11, 0.13], d ? 5 : 8))), { c: (f) => (f.g % 6 === 0 ? '#2f4a5c' : '#3b5d73'), v: 0.05, top: 0.12, surf: 'cloth', sway: (_x, y) => Math.max(0, 1.35 - y) * 0.07 }));
  if (!d) out.push(part(join(...[0.7, 0.92, 1.14, 1.36].map((y) => xf(block(0.045, 0.045, 0.02, { bev: 0 }), { p: [0.07, y, 0.24 - (y - 0.7) * 0.08] }))), brass), part(loft([{ y: 1.93, r: 0.3 }, { y: 1.945, r: 0.3 }, { y: 1.95, r: 0.15 }, { y: 2.12, r: 0.12 }, { y: 2.13, r: 0.02 }], { n: 13 }), { c: '#3b322b', v: 0.06, top: 0.14, surf: 'cloth' }), part(join(...[-1, 1].flatMap((s) => [0, 1, 2].map((i) => xf(cloth({ w0: 0.03, w1: 0.01, len: 0.18, cols: 1, rows: 1 }), { p: [s * 0.86, 1.5 + s * 0.04, 0], r: [0, 0, s * (0.6 + i * 0.4)] })))), { c: '#b09a58', surf: 'cloth' })); return out;
}
/** The Abbot's chair. One arm of it is worn down to a groove: the side of the rope. */
const abbotChair = (_v: number, d: Detail): Prop => [part(join(xf(block(1.15, 0.5, 1, { y0: 0, bev: d ? 0 : 0.04 }), {}), xf(block(1.25, 0.16, 1.08, { bev: 0.03 }), { p: [0, 0.56, 0] }), xf(block(1.2, 1.9, 0.24, { y0: 0.5, bev: 0.04, tx: 0.86 }), { p: [0, 0, -0.44], r: [-0.05, 0, 0] }), xf(block(0.2, 0.52, 0.94, { y0: 0.6, bev: 0.03 }), { p: [-0.52, 0, 0] }), xf(block(0.2, 0.33, 0.94, { y0: 0.6, bev: 0.03 }), { p: [0.52, 0, 0] }), ...(d ? [] : [xf(loft([{ y: -0.12, r: 0.05 }, { y: 0.12, r: 0.05 }], { n: 6 }), { r: [0, 0, Q], p: [0.52, 0.95, 0.12] }), ...[-0.4, 0.4].map((x) => xf(loft([{ y: 2.3, r: 0.12 }, { y: 2.46, r: 0.14 }, { y: 2.62, r: 0.03 }], { n: 7 }), { p: [x, 0, -0.55] }))])), trim)];
/** A table that has slid down with the floor and one plate on it that has not: there is a nail through it. */
const nailedPlate = (): Prop => [part(xf(loft([{ y: 0, r: 0.08 }, { y: 0.02, r: 0.17 }, { y: 0.035, r: 0.18 }], { n: 12 }), {}), { c: '#a9a08c', v: 0.04, top: 0.16, surf: 'plaster' }), part(join(xf(block(0.022, 0.1, 0.022, { y0: 0, bev: 0 }), {}), xf(block(0.06, 0.014, 0.06, { bev: 0 }), { p: [0, 0.105, 0] })), iron)];
/** One hat, set down on a bollard by somebody who meant to come back for it. */
const lastHat = (_v: number, d: Detail): Prop => [part(join(loft([{ y: -0.3, r: 0.34 }, { y: 0.5, r: 0.3 }, { y: 0.78, r: 0.33 }, { y: 0.9, r: 0.24 }], { n: d ? 6 : 10 })), trim), part(xf(loft([{ y: 0, r: 0.31 }, { y: 0.015, r: 0.31 }, { y: 0.02, r: 0.155 }, { y: 0.17, r: 0.125 }, { y: 0.175, r: 0.02 }], { n: d ? 7 : 14 }), { p: [0.02, 0.9, 0], r: [0.05, 0, 0.09] }), { c: '#5d4b3c', v: 0.07, top: 0.16, surf: 'cloth' })];

const two = (build: (v: number, d: Detail) => Prop, more: Partial<Piece> = {}): Piece => ({ build: (v) => build(v, 0), plain: (v) => build(v, 1), bake: true, lod: 40, hide: 200, ...more });
export const ONCE_PIECES: Readonly<Record<string, Piece>> = {
  abbey_lodge_top: two(lodgeTop, { hide: 60 }), abbey_keys: two(keys, { hide: 50, lod: 20 }), abbey_porter: two(porterChair, { hide: 50, lod: 20 }), abbey_stair_vault: two(stairVault, { hide: 90 }), abbey_stair_window: two(stairWindow, { hide: 90 }), abbey_vault_kitchen: two((_v, d) => wayVault(UP_TO_KITCHEN, 2.1, d, 12), { hide: 60 }), abbey_vault_toll: two((_v, d) => wayVault(UP_TO_TOLL, 2.3, d, 7.7), { hide: 60 }),
  abbey_tun: two(greatTun, { hide: 120 }), abbey_stack: { variants: 3, build: (v) => stack(v, 0), plain: (v) => stack(v, 1), bake: false, lod: 16, hide: 70 }, abbey_chandler: two(chandler, { lod: 34, hide: 400 }), abbey_scarecrow: two(scarecrow), abbey_seat: two(abbotChair), abbey_nailed: { build: nailedPlate, bake: true, hide: 40 }, abbey_lasthat: two(lastHat),
};
