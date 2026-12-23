import { block, join, loft, rock, tube, warp, xf, type Paint, type Poly, type V3 } from '../../../materials/geo/index.ts';
import { extrude } from '../../kit/carpentry.ts';
import { part, type Prop } from '../../kit/prop.ts';
import { TAU, cutStone, dice, flame, ivory, oakDark, wax, type Piece, type Where } from './common.ts';

/** What the masons made: pillars, tombs, windows, and what is left of saints. */

/** Clustered shaft: `lobes` half columns round a core. */
const shaft = (r: number, y0: number, y1: number, lobes: number): Poly => warp(loft([{ y: y0, r }, { y: (y0 + y1) / 2, r: r * 0.985 }, { y: y1, r: r * 0.97 }], { n: lobes * 5 }), (x, y, z) => { const a = Math.atan2(x, z), k = 0.86 + 0.2 * Math.abs(Math.cos((a * lobes) / 2)) ** 0.7; return [x * k, y, z * k]; });
const drum = (list: readonly (readonly [number, number])[], n = 8): Poly => loft(list.map(([y, r]) => ({ y, r })), { n, phase: Math.PI / n });

function pillar(_v: number, at: Where): Prop {
  const h = Math.max(2.5, at.tall / 1), tide: Paint = { ...cutStone(at), fade: [0, 2.2, 0.55] };
  return [
    part(join(drum([[-0.2, 0.74], [0.34, 0.74], [0.4, 0.68]]), drum([[0.4, 0.64], [0.52, 0.67], [0.62, 0.58], [0.72, 0.6], [0.8, 0.52]], 20)), tide),
    part(shaft(0.52, 0.75, h - 0.75, 8), { ...tide, crease: 70 }),
    part(join(drum([[h - 0.78, 0.5], [h - 0.72, 0.58], [h - 0.66, 0.5]], 20), warp(drum([[h - 0.66, 0.5], [h - 0.4, 0.56], [h - 0.12, 0.8]], 16), (x, y, z) => { const a = Math.atan2(x, z), t = Math.max(0, y - h + 0.6) * 1.6; return [x * (1 + 0.1 * t * Math.cos(a * 8)), y, z * (1 + 0.1 * t * Math.cos(a * 8))]; }), drum([[h - 0.14, 0.84], [h + 0.12, 0.88]])), cutStone(at)),
  ];
}
function column(_v: number, at: Where): Prop {
  const h = Math.max(2.4, Math.min(at.tall, 6.4));
  return [part(join(drum([[-0.1, 0.42], [0.22, 0.42], [0.26, 0.36]]), drum([[0.26, 0.36], [0.34, 0.38], [0.44, 0.28], [h * 0.5, 0.285], [h - 0.5, 0.26], [h - 0.44, 0.32], [h - 0.4, 0.26], [h - 0.12, 0.42]], 16), drum([[h - 0.12, 0.46], [h, 0.48]])), { ...cutStone(at), fade: [0, 1.8, 0.6] })];
}
function lowPillar(_v: number, at: Where): Prop {
  const h = Math.max(1.6, at.tall);
  return [part(join(drum([[-0.2, 0.8], [0.3, 0.8], [0.4, 0.7]]), drum([[0.4, 0.66], [h * 0.5, 0.68], [h - 0.55, 0.64]], 14), drum([[h - 0.55, 0.66], [h - 0.2, 0.86], [h + 0.1, 0.9]])), { ...cutStone(at, 1), fade: [0, 1.8, 0.55], crease: 60 })];
}
/** Between the walk and the water: a pair of small columns on a parapet. */
function arcadePier(_v: number, at: Where): Prop {
  const h = Math.max(2, at.tall), col = (x: number): Poly => xf(drum([[0.9, 0.17], [1.0, 0.2], [1.08, 0.13], [h - 0.55, 0.125], [h - 0.48, 0.17], [h - 0.42, 0.13], [h - 0.18, 0.23]], 12), { p: [x, 0, 0] });
  return [part(join(block(1.06, 0.95, 0.96, { y0: -0.2, bev: 0.05 }), xf(block(1.2, 0.14, 1.1, { bev: 0.04 }), { p: [0, 0.82, 0] }), col(-0.26), col(0.26), xf(block(1.02, 0.24, 0.7, { bev: 0.05 }), { p: [0, h - 0.08, 0] })), { ...cutStone(at), fade: [0, 1.6, 0.55] })];
}
const stump = (v: number, at: Where): Prop => [part(warp(drum([[-0.1, 0.75], [0.3, 0.74], [0.36, 0.6], [1.0, 0.57]], 14), (x, y, z) => [x, y > 0.8 ? y + 0.18 * Math.sin(x * 5 + v) + 0.12 * Math.cos(z * 6) : y, z]), cutStone(at))];

function altar(_v: number, at: Where): Prop {
  return [part(join(block(3.2, 0.95, 1.2, { y0: 0, bev: 0.04 }), xf(block(3.6, 0.18, 1.5, { bev: 0.05 }), { p: [0, 1.02, 0] }), ...[-1.2, -0.4, 0.4, 1.2].map((x) => xf(block(0.12, 0.7, 0.1), { p: [x, 0.5, 0.62] }))), cutStone(at)), part(join(xf(block(1.1, 0.035, 1.56), { p: [0, 1.13, 0] }), xf(block(1.1, 0.62, 0.03), { p: [0, 0.83, 0.78] })), { c: (f) => (f.nz > 0.5 && f.y < 0.7 ? '#8c7434' : '#5b2527'), v: 0.05, surf: 'cloth' })];
}
const font = (_v: number, at: Where): Prop => [part(join(drum([[0, 0.8], [0.22, 0.8], [0.24, 0.62], [0.34, 0.6], [0.42, 0.34], [0.7, 0.36], [0.82, 0.68], [1.06, 0.74], [1.1, 0.7]])), cutStone(at)), part(xf(loft([{ y: 1.085, r: 0.58 }, { y: 1.09, r: 0.56 }], { n: 16 }), {}), { c: '#1f3233', v: 0, top: 0, surf: 'none' })];
function well(_v: number, at: Where): Prop {
  return [
    part(join(loft([{ y: -0.2, r: 1.25 }, { y: 0.9, r: 1.2 }, { y: 0.92, r: 1.3 }, { y: 1.06, r: 1.3 }], { n: 16, capTop: false }), loft([{ y: 1.06, r: 1.3 }, { y: 1.07, r: 0.98 }], { n: 16, capTop: false, capBot: false })), cutStone(at)),
    part(loft([{ y: 0.72, r: 1.0 }, { y: 0.73, r: 0.98 }], { n: 16 }), { c: '#0d1517', v: 0, top: 0, surf: 'none' }),
    part(join(...[-1, 1].map((s) => xf(block(0.18, 2.5, 0.2, { y0: 0.9 }), { p: [s * 1.12, 0, 0] })), xf(block(2.7, 0.18, 0.18), { p: [0, 3.3, 0] }), xf(loft([{ y: -0.95, r: 0.09 }, { y: 0.95, r: 0.09 }], { n: 8 }), { r: [0, 0, Math.PI / 2], p: [0, 2.6, 0] })), oakDark),
    part(join(tube([[0.1, 2.5, 0.1], [0.12, 1.4, 0.12]], [0.022, 0.022], 5), xf(loft([{ y: 0, r: 0.14 }, { y: 0.3, r: 0.18 }], { n: 9 }), { p: [0.12, 1.08, 0.12] })), { c: '#5b4a36', surf: 'timber' }),
  ];
}
/** A saint with her hands folded. Broken: only what is left up to the knees, the rest beside it. */
function statue(v: number, at: Where, broken = false): Prop {
  const st: Paint = { ...cutStone(at), fade: [0, 1.4, 0.7] };
  const robe = warp(loft([{ y: 0.8, r: 0.44 }, { y: 1.3, r: 0.36 }, { y: 1.9, r: 0.27 }, { y: 2.4, rx: 0.34, rz: 0.24 }, { y: 2.62, rx: 0.2, rz: 0.16 }], { n: 20 }), (x, y, z) => { const a = Math.atan2(x, z), k = 1 + 0.1 * Math.cos(a * 9 + v) * Math.max(0, 2.2 - y); return [x * k, y, z * k]; });
  const base = join(block(1.05, 0.5, 1.05, { y0: -0.05, bev: 0.04 }), xf(block(0.86, 0.34, 0.86, { bev: 0.06 }), { p: [0, 0.62, 0] }));
  if (broken) {
    const q = dice(v + 3), knees = warp(loft([{ y: 0.8, r: 0.44 }, { y: 1.15, r: 0.38 }, { y: 1.34, r: 0.3 }], { n: 16 }), (x, y, z) => [x, y > 1.3 ? y + 0.16 * Math.sin(x * 9) + 0.1 * Math.cos(z * 7) : y, z]);
    return [part(join(base, knees, xf(rock(q, 0.2, { detail: 2, cuts: 0, rough: 0.05, squash: [0.85, 1.1, 0.95] }), { p: [0.95, 0.14, 0.6] }), xf(rock(q, 0.34, { cuts: 5 }), { p: [-0.75, 0.12, 0.8] })), st)];
  }
  const hood = loft([{ y: 2.55, r: 0.2 }, { y: 2.72, r: 0.2 }, { y: 2.92, r: 0.17 }, { y: 3.04, r: 0.05 }], { n: 14 }), arms = join(...[-1, 1].map((s) => tube([[s * 0.33, 2.32, 0], [s * 0.34, 1.95, 0.14], [s * 0.05, 2.08, 0.33]], [0.11, 0.1, 0.07], 8)));
  return [part(join(base, robe, hood, arms), st), part(xf(rock(dice(2), 0.125, { detail: 2, cuts: 0, rough: 0.02, squash: [0.85, 1.15, 0.7] }), { p: [0, 2.72, 0.12] }), { ...st, c: '#6f6b60' })];
}
function sarcophagus(v: number, at: Where): Prop {
  const st = cutStone(at), q = dice(v + 40), lid = join(extrude([[-0.85, 0.92], [0.85, 0.92], [0.85, 1.02], [0.5, 1.14], [-0.5, 1.14], [-0.85, 1.02]], -1.5, 1.5));
  const out: Prop = [part(join(block(1.6, 0.8, 2.86, { y0: 0, bev: 0.03 }), xf(block(1.72, 0.18, 3.0, { bev: 0.04 }), { p: [0, 0.08, 0] }), ...[-1, 0, 1].flatMap((z) => [-1, 1].map((s) => xf(block(0.06, 0.5, 0.62), { p: [s * 0.8, 0.5, z * 0.9] })))), st)];
  // One lid in three no longer lies as it was laid.
  out.push(part(xf(lid, { r: [0, Math.PI / 2 + (v === 1 ? 0.22 : 0), 0], p: [v === 1 ? 0.2 : 0, 0, v === 1 ? 0.12 : 0] }), st));
  if (v !== 1) out.push(part(join(xf(loft([{ y: -1.05, rx: 0.2, rz: 0.12 }, { y: -0.2, rx: 0.27, rz: 0.16 }, { y: 0.6, rx: 0.32, rz: 0.18 }, { y: 0.8, rx: 0.14, rz: 0.12 }], { n: 12 }), { r: [-Math.PI / 2, 0, 0], p: [0, 1.16, 0] }), xf(rock(q, 0.16, { detail: 2, cuts: 0, rough: 0.03 }), { p: [0, 1.26, -0.95] })), st));
  return out;
}
const tomb = (v: number, at: Where): Prop => sarcophagus(v, at).slice(0, 2);
const plinth = (_v: number, at: Where): Prop => [part(join(block(0.7, 0.7, 0.7, { y0: 0, bev: 0.04 }), xf(block(0.84, 0.12, 0.84, { bev: 0.03 }), { p: [0, 0.74, 0] })), cutStone(at)), part(xf(loft([{ y: 0, r: 0.1 }, { y: 0.03, r: 0.05 }, { y: 0.14, r: 0.045 }, { y: 0.2, r: 0.12 }, { y: 0.34, r: 0.13 }], { n: 12 }), { p: [0, 0.8, 0] }), { c: '#8d7234', v: 0.05, top: 0.25, surf: 'metal' })];
function balustrade(v: number, at: Where): Prop {
  const q = dice(v + 61), posts: Poly[] = [], from = -1.5, to = v === 1 ? 0.4 : 1.5;
  for (let x = from + 0.25; x < to; x += 0.42) posts.push(xf(drum([[0.16, 0.1], [0.24, 0.07], [0.5, 0.11], [0.74, 0.06], [0.82, 0.1]], 8), { p: [x, 0, 0] }));
  return [part(join(block(3, 0.18, 0.38, { y0: 0 }), ...posts, xf(block(to - from, 0.16, 0.36, { bev: 0.04 }), { p: [(from + to) / 2, 0.9, 0] }), ...(v === 1 ? [xf(rock(q, 0.24, { cuts: 5 }), { p: [0.95, 0.24, 0.2] }), xf(rock(q, 0.17, { cuts: 5 }), { p: [1.35, 0.16, -0.16] })] : [])), cutStone(at))];
}
function rubble(v: number, at: Where, big = false): Prop {
  const q = dice(v + (big ? 90 : 70)), R = big ? 1.75 : 1.05, H = big ? 1.55 : 0.6, blocks: Poly[] = [], grit: Poly[] = [];
  for (let i = 0; i < (big ? 24 : 13); i++) { const a = q() * TAU, d = Math.sqrt(q()) * R, k = (big ? 0.42 : 0.28) * (0.7 + q() * 0.8), y = Math.max(0, (1 - d / R) * H * (0.4 + q() * 0.6)); blocks.push(i % 3 ? xf(block(k * 1.5, k, k * 1.1, { bev: 0.04 }), { p: [Math.sin(a) * d, y + k * 0.3, Math.cos(a) * d], r: [q() - 0.5, q() * 6, q() - 0.5] }) : xf(rock(q, k * 0.8, { cuts: 6 }), { p: [Math.sin(a) * d, y + k * 0.3, Math.cos(a) * d] })); }
  for (let i = 0; i < 10; i++) { const a = q() * TAU, d = R * (0.75 + q() * 0.6); grit.push(xf(rock(q, 0.06 + q() * 0.09, { detail: 1, cuts: 3 }), { p: [Math.sin(a) * d, 0.03, Math.cos(a) * d] })); }
  const out: Prop = [part(join(warp(rock(q, R * 0.85, { detail: 2, cuts: 0, rough: 0.16, squash: [1, H / R, 1] }), (x, y, z) => [x, Math.max(-0.1, y), z])), { c: '#4a473e', v: 0.06, surf: 'earth' }), part(join(...blocks, ...grit), cutStone(at))];
  if (big) out.push(part(join(xf(block(0.26, 3.1, 0.28), { p: [0.4, 1.1, 0.3], r: [0.9, 0.4, 0.3] }), xf(block(0.22, 2.3, 0.24), { p: [-0.7, 0.9, -0.2], r: [-0.7, 1.2, 0.5] })), oakDark));
  return out;
}

/** Pointed opening with tracery. The glass is what light comes in by; v = 1 has some colour left in it. */
function lancet(v: number, at: Where): Prop {
  const w = 0.86, h = 2.3, top = 1.35, stone = cutStone(at), arc = (r: number, z: number): V3[] => { const pts: V3[] = [[-r, -h, z]]; for (let i = 0; i <= 10; i++) { const t = i / 10, s = -1 + 2 * t; pts.push([r * s, h * 0.35 + top * (r / w) * Math.sqrt(1 - Math.abs(s) ** 1.7), z]); } pts.push([r, -h, z]); return pts; };
  const bar = (r: number, z: number, thick: number): Poly => { const p = arc(r, z); return tube(p, p.map(() => thick), 6); };
  const out: Prop = [part(join(bar(w + 0.16, 0.06, 0.15), xf(block(w * 2 + 0.7, 0.2, 0.4, { bev: 0.05 }), { p: [0, -h - 0.04, 0.1] })), stone), part(join(xf(block(0.09, h * 1.72, 0.12), { p: [0, -h * 0.16, 0.05] }), ...[-0.5, 0.5].map((s) => xf(tube(Array.from({ length: 9 }, (_, i): V3 => { const a = (i / 8) * TAU; return [Math.sin(a) * 0.24, Math.cos(a) * 0.24, 0]; }), Array.from({ length: 9 }, () => 0.045), 5), { p: [s * 0.86, h * 0.36, 0.05] })), xf(tube(Array.from({ length: 11 }, (_, i): V3 => { const a = (i / 10) * TAU; return [Math.sin(a) * 0.3, Math.cos(a) * 0.3, 0]; }), Array.from({ length: 11 }, () => 0.045), 5), { p: [0, h * 0.35 + 0.72, 0.05] })), stone)];
  // Panes: every one a little different, some gone.
  const q = dice(v * 5 + 7), panes: Poly[] = [], gaps: Poly[] = [], hue = v ? ['#8aa7b4', '#7b93a8', '#b59a62', '#7c5560', '#8fa9a0'] : ['#93abb4', '#a3b7bc', '#879fa9', '#9ab0b3', '#8fa6b0'];
  for (let i = 0; i < 4; i++) for (let k = 0; k < 9; k++) { const x = (i - 1.5) * (w / 2), y = -h + 0.2 + k * 0.42, lim = y < h * 0.35 ? w : w * Math.sqrt(Math.max(0, 1 - ((y - h * 0.35) / top) ** 2)); if (Math.abs(x) > lim - 0.05) continue; (q() < 0.16 ? gaps : panes).push(xf(block(w / 2 - 0.035, 0.385, 0.03), { p: [x, y, -0.02 + (q() - 0.5) * 0.02], r: [(q() - 0.5) * 0.06, (q() - 0.5) * 0.06, 0] })); }
  if (panes.length) out.push(part(join(...panes), { c: (f) => hue[(f.g / 6 | 0) % 5]!, glow: 0.62, v: 0.08, surf: 'none' }));
  if (gaps.length) out.push(part(join(...gaps), { c: '#c7d9de', glow: 0.95, v: 0.02, surf: 'none' }));
  return out;
}
function rose(_v: number, at: Where): Prop {
  const R = 2.5, stone = cutStone(at), hoop = (r: number, t: number, n = 28): Poly => tube(Array.from({ length: n + 1 }, (_, i): V3 => { const a = (i / n) * TAU; return [Math.sin(a) * r, Math.cos(a) * r, 0.05]; }), Array.from({ length: n + 1 }, () => t), 6), q = dice(9), panes: Poly[] = [];
  const spokes = Array.from({ length: 12 }, (_, i) => { const a = (i / 12) * TAU; return tube([[Math.sin(a) * 0.55, Math.cos(a) * 0.55, 0.05], [Math.sin(a) * R, Math.cos(a) * R, 0.05]], [0.055, 0.07], 5); }), foils = Array.from({ length: 12 }, (_, i) => { const a = ((i + 0.5) / 12) * TAU; return xf(hoop(0.36, 0.045, 10), { p: [Math.sin(a) * 1.95, Math.cos(a) * 1.95, 0] }); });
  for (let i = 0; i < 24; i++) for (const [r0, r1] of [[0.1, 0.55], [0.6, 1.4], [1.45, 2.45]] as const) { if (q() < 0.1) continue; const a0 = (i / 24) * TAU + 0.02, a1 = ((i + 1) / 24) * TAU - 0.02, P = (a: number, r: number, z: number): V3 => [Math.sin(a) * r, Math.cos(a) * r, z]; panes.push({ p: [...P(a0, r0, 0), ...P(a1, r0, 0), ...P(a1, r1, 0), ...P(a0, r1, 0)], f: [0, 2, 1, 0, 3, 2], g: [0, 0] }); }
  return [part(join(hoop(R + 0.18, 0.2), hoop(0.55, 0.07, 16), hoop(1.42, 0.05, 24), ...spokes, ...foils), stone), part(join(...panes), { c: (f) => ['#8d4a55', '#5f7fa6', '#b38f4c', '#6b5a92', '#7fa3a0', '#a8646a'][f.g % 6]!, glow: 0.8, v: 0.08, surf: 'none' })];
}
/** A hollow in the wall with somebody's bones or somebody's candle. */
const niche = (v: number, at: Where): Prop => [part(join(...[-1, 1].map((s) => xf(block(0.16, 1.1, 0.24), { p: [s * 0.5, 0, 0.08] })), xf(block(1.2, 0.16, 0.34), { p: [0, -0.6, 0.12] }), xf(tube([[-0.5, 0.5, 0.08], [-0.3, 0.8, 0.08], [0, 0.95, 0.08], [0.3, 0.8, 0.08], [0.5, 0.5, 0.08]], [0.1, 0.1, 0.1, 0.1, 0.1], 6), {})), cutStone(at)), part(join(xf(block(0.86, 1.1, 0.03), { p: [0, 0, 0.012] }), xf(block(0.6, 0.34, 0.03), { p: [0, 0.68, 0.012] })), { c: '#15140f', v: 0, top: 0, surf: 'none' }), ...(v % 2 ? [part(xf(rock(dice(v), 0.13, { detail: 1, cuts: 1, squash: [0.85, 1, 1] }), { p: [0, -0.4, 0.16] }), ivory)] : [part(xf(loft([{ y: 0, r: 0.05 }, { y: 0.2, r: 0.045 }], { n: 8 }), { p: [0.05, -0.52, 0.16] }), wax), flame([0.05, -0.31, 0.16], 0.9)])];

export const STONEWORK: Readonly<Record<string, Piece>> = {
  pillar: { bake: true, build: pillar }, column: { bake: true, build: column }, low_pillar: { bake: true, build: lowPillar }, arcade_pier: { bake: true, build: arcadePier }, stump: { variants: 2, build: stump },
  altar: { bake: true, build: altar }, font: { build: font }, well: { bake: true, build: well }, statue: { variants: 2, bake: true, build: (v, at) => statue(v, at) }, statue_broken: { variants: 2, build: (v, at) => statue(v, at, true) },
  sarcophagus: { variants: 3, bake: true, build: sarcophagus }, tomb: { variants: 2, build: tomb }, plinth: { build: plinth }, balustrade: { variants: 3, build: balustrade }, rubble: { variants: 3, build: (v, at) => rubble(v, at) }, rubble_big: { variants: 2, bake: true, build: (v, at) => rubble(v, at, true) },
  window: { variants: 2, bake: true, build: lancet }, rose_window: { bake: true, build: rose }, niche: { variants: 2, bake: true, hide: 34, build: niche },
};
