import { ABBEY_WALLS, groundOf } from '@frontier/shared';
import { block, join, xf, type Paint, type Poly } from '../../../materials/geo/index.ts';
import { part, type Prop } from '../../kit/prop.ts';
import { joiner } from '../../../materials/kitPage.ts';
import { dice, living, type Piece } from './common.ts';

/**
 * The dry walls of the Vines, each in one piece along its whole line. The ground says how high the terrace above it lies and how deep the one below:
 * where a way goes through, or where it has come down of itself, the wall runs out into the slope. In the world's metres, its foot at 0/0/0.
 */
/** `NEAR`: so far before and behind it the ground is asked. Further off, and a ramp would look like a wall to it. */
const STEP = 1.05, NEAR = 1.15, noise = (a: number, b: number): number => { const s = Math.sin(a * 12.9898 + b * 78.233) * 43758.5453; return s - Math.floor(s); };
const face: Paint = { c: (f) => { const q = noise(f.g, 3); return f.ny > 0.75 ? (q > 0.6 ? '#6f7356' : '#7d7a66') : q > 0.82 ? '#8d8672' : q > 0.5 ? '#77715f' : q > 0.2 ? '#6b6556' : '#59564a'; }, v: 0.09, top: 0.1, surf: 'brick' };
const cope: Paint = { c: (f) => (f.g % 7 === 0 ? '#6d7255' : f.g % 3 ? '#918a76' : '#a19a85'), v: 0.09, top: 0.18, surf: 'stone' };

function terraceWall(i: number, plain = false): Prop {
  const line = ABBEY_WALLS[i]!, g = groundOf('drowned_abbey').tiers[0]!, q = dice(i * 71 + 9), at: { x: number; z: number; nx: number; nz: number; hi: number; lo: number; /** Beyond the end of what lies below: there it stands on the rock, on footings of its own. */ over?: boolean }[] = [];
  const h = (x: number, z: number): number => (g.inside(x, z) ? g.height(x, z) : NaN);
  for (let k = 0; k + 1 < line.length; k++) {
    const [ax, az] = line[k]!, [bx, bz] = line[k + 1]!, l = Math.hypot(bx - ax, bz - az), n = Math.max(1, Math.round(l / (plain ? STEP * 3.4 : STEP))), nx = (bz - az) / l, nz = -(bx - ax) / l, s = nz > 0 ? -1 : 1;
    for (let j = 0; j < n + (k + 2 === line.length ? 1 : 0); j++) { const t = j / n, x = ax + (bx - ax) * t, z = az + (bz - az) * t; at.push({ x, z, nx: nx * s, nz: nz * s, hi: h(x - nx * s * NEAR, z - nz * s * NEAR), lo: h(x + nx * s * NEAR, z + nz * s * NEAR) }); }
  }
  // At its ends the ground falls away to somewhere else altogether: that is not the terrace, and no wall reaches down there.
  for (const key of ['hi', 'lo'] as const) { const all = at.map((p) => p[key]).filter(Number.isFinite).sort((a, b) => a - b), usual = all[all.length >> 1] ?? 0; for (const p of at) if (!(Math.abs(p[key] - usual) <= 6.5)) { p[key] = NaN; if (key === 'lo') p.over = true; } }
  // Where the ground says nothing the last word holds; and no height jumps, for a wall was laid by eye along a string.
  for (const key of ['hi', 'lo'] as const) { let last = at.find((p) => Number.isFinite(p[key]))?.[key] ?? 0; for (const p of at) { if (Number.isFinite(p[key])) last = p[key]; p[key] = last; } for (let turn = 0; turn < 3; turn++) { const was = at.map((p) => p[key]); at.forEach((p, k) => { p[key] = (was[Math.max(0, k - 1)]! + was[k]! * 2 + was[Math.min(at.length - 1, k + 1)]!) / 4; }); } }
  for (let turn = 0; turn < 2; turn++) { const was = at.map((p) => [p.nx, p.nz] as const); at.forEach((p, k) => { const a = was[Math.max(0, k - 1)]!, b = was[Math.min(at.length - 1, k + 1)]!, x = a[0] + was[k]![0] + b[0], z = a[1] + was[k]![1] + b[1], l = Math.hypot(x, z) || 1; p.nx = x / l; p.nz = z / l; }); }
  const p: number[] = [], f: number[] = [], gr: number[] = [], stones: Poly[] = [], ROWS = plain ? 1 : 5, across = ROWS + 3;
  at.forEach((c, k) => {
    const tall = c.hi - c.lo, t = Math.max(0, Math.min(1, (tall - 0.7) / 1.1)), whole = t * t * (3 - 2 * t), sag = 0.16 * (noise(Math.floor(k / 6), i) - 0.5), top = c.lo - 0.7 + (tall + 0.86 + sag) * whole, foot = c.lo - (c.over ? 7 : 0.8), belly = 0.32 * Math.max(0, noise(Math.floor(k / 9), i + 5) - 0.45);
    const put = (out: number, y: number): void => { p.push(c.x + c.nx * out, y, c.z + c.nz * out); };
    put(-1.05, top - 0.5); put(-0.95, top); put(0.2, top);
    for (let r = 1; r <= ROWS; r++) { const d = r / ROWS, y = top + (foot - top) * d; put(0.2 + 0.62 * d + belly * Math.sin(d * Math.PI) + 0.13 * (noise(k * 1.7, r + i) - 0.5), y + 0.1 * (noise(k, r * 3.1) - 0.5)); }
    // What lies on top: flat stones, set down one by one, a few of them long gone.
    if (!plain && whole > 0.85 && k + 1 < at.length && q() > 0.06) { const e = at[k + 1]!, w = 1.32 + q() * 0.22; stones.push(xf(block(Math.hypot(e.x - c.x, e.z - c.z) * (0.86 + q() * 0.12), 0.2 + q() * 0.12, w, { y0: -0.04, bev: 0.045 }), { r: [(q() - 0.5) * 0.09, Math.atan2(-(e.z - c.z), e.x - c.x) + (q() - 0.5) * 0.16, (q() - 0.5) * 0.08], p: [(c.x + e.x) / 2 - c.nx * 0.32, top, (c.z + e.z) / 2 - c.nz * 0.32] })); }
    // Long stones let into it by whoever had to go up here every day.
    if (!plain && whole > 0.95 && tall > 3 && k % 37 === 11) for (let r = 0; r < 7; r++) { const d = r / 7, e = at[Math.min(at.length - 1, k + r)]!; stones.push(xf(block(0.62, 0.16, 0.95, { bev: 0.03 }), { r: [0, Math.atan2(e.nx, e.nz), 0], p: [e.x + e.nx * (0.95 - 0.5 * d), e.lo + 0.45 + d * (tall - 0.4), e.z + e.nz * (0.95 - 0.5 * d)] })); }
  });
  for (let k = 0; k + 1 < at.length; k++) for (let r = 0; r + 1 < across; r++) { const a = k * across + r, b = a + across; f.push(a, a + 1, b + 1, a, b + 1, b); const id = Math.floor(k / 1.5) * 9 + r; gr.push(id, id); }
  // Its two ends: the stones across it, and behind them the earth it holds, for some metres, for the rock begins only there.
  for (const [k, turn] of [[0, 1], [at.length - 1, 0]] as const) {
    const a = k * across, c = at[k]!, round = Array.from({ length: across - 1 }, (_, r) => a + r + 1), foot = p[(a + across - 1) * 3 + 1]!, top = p[a * 3 + 1]!;
    for (const [out, y] of [[-7, foot], [-7, top]] as const) { round.push(p.length / 3); p.push(c.x + c.nx * out, y, c.z + c.nz * out); }
    for (let r = 0; r + 1 < round.length; r++) { if (turn) f.push(a, round[r + 1]!, round[r]!); else f.push(a, round[r]!, round[r + 1]!); gr.push(r); }
  }
  return [part({ p, f, g: gr, crease: 38 }, joiner.piece ? { ...face, surf: 'stone' } : face), ...(stones.length ? [part(join(...stones), cope)] : [])];
}
/** What has come down from First Sight lies round the foot of its rock as high as a house; nobody walks on it, but one looks at it from below. */
function scree(plain: boolean): Prop {
  const g = groundOf('drowned_abbey').tiers[0]!, S = plain ? 3 : 1.1, X0 = 42, Z0 = 68, cols = Math.round(48 / S), rows = Math.round(50 / S), p: number[] = [], f: number[] = [], gr: number[] = [];
  const low = (x: number, z: number): number | null => { const y = g.inside(x, z) ? g.height(x, z) : null; return y !== null && y < 14 ? y : null; }, depth = (x: number, z: number): number => { for (let r = 1; r < 12; r += 1) for (let a = 0; a < 12; a++) if (low(x + Math.sin(a * 0.5236) * r, z + Math.cos(a * 0.5236) * r) !== null) return r; return 12; };
  // Right on the line of the cliff the ground is halfway up it: there it counts as low as beside it, or a spike as high as a house would stand there.
  const foot = (x: number, z: number): number | null => { const y = low(x, z); if (y === null) return null; let least = y; for (let a = 0; a < 8; a++) { const q = low(x + Math.sin(a * 0.7854) * 1.4, z + Math.cos(a * 0.7854) * 1.4); if (q !== null && q < least) least = q; } return y - least > 2 ? least : y; };
  for (let j = 0; j <= rows; j++) for (let i = 0; i <= cols; i++) { const x = X0 + i * S, z = Z0 + j * S, here = foot(x, z), base = Math.max(-0.4, Math.min(5, 0.2 + ((z - 72) / 58) * 4.8)); p.push(x, here !== null ? here - 0.5 : base - 0.3 + depth(x, z) * 0.62 + 1.5 * (noise(i * 0.7, j * 1.3) - 0.5), z); }
  for (let j = 0; j < rows; j++) for (let i = 0; i < cols; i++) { const a = j * (cols + 1) + i, b = a + cols + 1; f.push(a, b, a + 1, a + 1, b, b + 1); const id = Math.floor(noise(i, j) * 97); gr.push(id, id); }
  return [part({ p, f, g: gr, crease: joiner.piece ? 50 : 4 }, living({ c: (q) => (q.g % 4 === 0 ? '#6a665a' : q.g % 3 ? '#7d7766' : '#8a8371'), v: 0.12, top: 0.16, surf: 'stone' }))];
}
const piece = (i: number): Piece => ({ build: () => terraceWall(i), plain: () => terraceWall(i, true), bake: true, lod: 60, hide: 500, cut: { world: true, tide: 0 } });
export const TERRACE_PIECES: Readonly<Record<string, Piece>> = Object.fromEntries([...ABBEY_WALLS.map((_, i): [string, Piece] => [`abbey_terrace_${i + 1}`, piece(i)]), ['abbey_scree', { build: () => scree(false), plain: () => scree(true), bake: true, lod: 60, hide: 400, cut: { world: true } }]]);
export const TERRACES_AT = [...ABBEY_WALLS.map((_, i) => ({ kind: `abbey_terrace_${i + 1}`, x: 0, z: 0, y: 0 })), { kind: 'abbey_scree', x: 0, z: 0, y: 0 }];
