import { mulberry32 } from '@frontier/shared';
import type { MaterialDef } from '@frontier/shared/crafts';
import { block, clump, join, loft, rock, shard, tube, warp, xf, type Paint, type Poly, type V3 } from '../materials/geo/index.ts';
import { part, type Prop } from '../env/kit/prop.ts';
import { FAR_BARK, FAR_GROWTH, FAR_ROCKS } from './looksFar.ts';

/**
 * What lies there to be taken, and what is left when one has taken it. Everybody has to see from forty metres which of the
 * two it is: a vein has its colour in it or a hole where it was, a trunk is long or cut, nettles stand or are stubble.
 * Metres, the foot at 0, the front towards +z.
 */
type Rnd = () => number;
const TAU = Math.PI * 2;

// ── Metal ──
export interface Rock { stone: string; shade: string; top: string; ore: string; /** Between the ore: what is darker in it. */ vein: string; glow: number }
const ROCKS: Readonly<Record<string, Rock>> = {
  bloom: { stone: '#6f6252', shade: '#5a4e42', top: '#6c7048', ore: '#a5492e', vein: '#7d3626', glow: 0.08 },
  candle_iron: { stone: '#6a6a6c', shade: '#525357', top: '#7c7c74', ore: '#b8944f', vein: '#8d6f3c', glow: 0.12 },
  ewe_iron: { stone: '#c2bca8', shade: '#9f9a88', top: '#8f9a68', ore: '#4f5b70', vein: '#3b4456', glow: 0.05 },
  ...FAR_ROCKS,
};
/**
 * The skin of a stone parted along an uneven slant: what lies on either side of it, and the line where it was cut. Nothing is laid on:
 * both halves together are the stone they came from.
 */
function parted(a: Poly, field: (x: number, y: number, z: number) => number): { low: Poly; high: Poly; line: [V3, V3][] } {
  const half = () => ({ q: { p: [], f: [], g: [], ...(a.crease !== undefined ? { crease: a.crease } : {}), ...(a.h ? { h: [] } : {}), ...(a.k ? { k: [] } : {}) } as Poly, had: new Map<string, number>() });
  const low = half(), high = half(), line: [V3, V3][] = [], at = (i: number): V3 => [a.p[i * 3]!, a.p[i * 3 + 1]!, a.p[i * 3 + 2]!], s = Array.from({ length: a.p.length / 3 }, (_, i) => field(...at(i)));
  const put = (o: ReturnType<typeof half>, key: string, v: V3): number => { let n = o.had.get(key); if (n === undefined) { n = o.q.p.length / 3; o.q.p.push(...v); o.had.set(key, n); } return n; };
  for (let t = 0; t < a.g.length; t++) {
    const c = [a.f[t * 3]!, a.f[t * 3 + 1]!, a.f[t * 3 + 2]!] as const, cut: V3[] = [];
    for (const [o, side] of [[low, -1], [high, 1]] as const) {
      const ring: number[] = [];
      for (let e = 0; e < 3; e++) {
        const i = c[e]!, k = c[(e + 1) % 3]!, si = s[i]! * side, sk = s[k]! * side;
        if (si >= 0) ring.push(put(o, String(i), at(i)));
        if (si >= 0 === sk >= 0) continue;
        const [m, n] = i < k ? [i, k] : [k, i], u = s[m]! / (s[m]! - s[n]!), [x, y] = [at(m), at(n)], v: V3 = [x[0] + (y[0] - x[0]) * u, x[1] + (y[1] - x[1]) * u, x[2] + (y[2] - x[2]) * u];
        ring.push(put(o, `${m}/${n}`, v)); if (side < 0) cut.push(v);
      }
      for (let k = 2; k < ring.length; k++) { o.q.f.push(ring[0]!, ring[k - 1]!, ring[k]!); o.q.g.push(a.g[t]!); if (a.h) o.q.h!.push(a.h[t]!); if (a.k) o.q.k!.push(a.k[t]!); }
    }
    if (cut.length === 2) line.push([cut[0]!, cut[1]!]);
  }
  return { low: low.q, high: high.q, line };
}
/** The step from the broken face down into a hole, to be seen from either side. */
function lip(line: readonly [V3, V3][], into: (v: V3) => V3): Poly {
  const o: Poly = { p: [], f: [], g: [], crease: 20 };
  line.forEach(([a, b], i) => { const n = o.p.length / 3; o.p.push(...a, ...b, ...into(b), ...into(a)); o.f.push(n, n + 1, n + 2, n, n + 2, n + 3, n + 2, n + 1, n, n + 3, n + 2, n); o.g.push(i, i, i, i); });
  return o;
}
/** Knocked off along a plane: whatever stood out over it lies in it now. */
const chopped = (a: Poly, [nx, ny, nz]: V3, d: number, [cx, cy, cz]: V3): Poly => { const l = Math.hypot(nx, ny, nz); return warp(a, (x, y, z) => { const over = Math.max(0, ((x - cx) * nx + (y - cy) * ny + (z - cz) * nz) / l - d) / l; return [x - nx * over, y - ny * over, z - nz * over]; }); };
function outcrop(r: Rnd, k: Rock, taken: boolean): Prop {
  // Three slabs that lean on each other, broken off before, behind and on top, so that there are faces one can read a seam on.
  const slabs: readonly (readonly [number, number, number, number, number])[] = [[-0.4, 0.5, -0.1, 0.8, -0.12], [0.44, 0.36, 0.04, 0.66, 0.2], [-0.02, 0.14, 0.46, 0.5, 0.08]], stone: Paint = { c: (f) => (f.ny > 0.8 ? k.top : f.g % 3 ? k.stone : k.shade), v: 0.09, top: 0.16, fade: [-0.2, 0.7, 0.62], surf: 'stone' };
  const w = Array.from({ length: 6 }, () => r() * TAU), rest: Poly[] = [], seam: Poly[] = [], steps: Poly[] = [];
  slabs.forEach(([x, y, z, s, lean], i) => {
    const at: V3 = [x, y, z], a = (r() - 0.5) * 0.7, tip = (r() - 0.5) * 0.5;
    let slab = xf(rock(r, s, { detail: 1, cuts: 9, rough: 0.05, depth: 0.55 }), { s: [1.1, 1.15, 0.92], p: at, r: [0.06, r() * TAU, lean] });
    for (const [n, d] of [[[Math.sin(a), 0.3, Math.cos(a)], 0.5], [[Math.sin(a + 0.3), 0.2, -Math.cos(a)], 0.5], [[tip, 1, 0.15 - r() * 0.3], 0.66], [[i === 1 ? 1 : -1, 0.12, tip], 0.68]] as const) slab = chopped(slab, n, d * s, at);
    const into = ([px, py, pz]: V3): V3 => [x + (px - x) * 0.84, y + (py - y) * 0.95, z + (pz - z) * 0.84];
    // The seam itself, broad and on one slant through all three; a second one that is only there in places; and a stringer that runs up from it.
    const slip = (i - 1) * 0.07, wave = (px: number, py: number, pz: number): number => 0.07 * Math.sin(px * 5.3 + pz * 4.1 + w[0]!) + 0.05 * Math.sin(py * 7.7 - pz * 8.3 + px * 3.1 + w[1]!), swell = (px: number, pz: number, q: number): number => Math.sin(px * 4.3 - pz * 3.9 + w[q]!) + 0.5 * Math.sin(px * 9.1 + pz * 7.3 + w[q + 1]!);
    const runs: readonly (readonly [across: (px: number, py: number, pz: number) => number, half: (px: number, pz: number) => number])[] = [
      [(px, py, pz) => py + px * 0.42 + pz * 0.1 + slip + wave(px, py, pz) - 0.5, (px, pz) => 0.085 + 0.055 * swell(px, pz, 2)],
      [(px, py, pz) => py + px * 0.3 + pz * 0.2 - slip + wave(pz, py, px) - 0.84, (px, pz) => 0.012 + 0.045 * swell(px, pz, 3)],
      [(px, py, pz) => px * 0.8 - py * 0.62 - pz * 0.25 + wave(py, px, pz) + 0.3 - i * 0.18, (px, pz) => 0.008 + 0.036 * swell(px, pz, 4)],
    ];
    let whole: Poly[] = [slab];
    for (const [across, half] of runs) whole = whole.flatMap((q) => {
      const below = parted(q, (px, py, pz) => across(px, py, pz) + half(px, pz)), above = parted(below.high, (px, py, pz) => across(px, py, pz) - half(px, pz));
      seam.push(taken ? warp(above.low, (px, py, pz) => into([px, py, pz])) : above.low); if (taken) steps.push(lip(below.line, into), lip(above.line, into));
      return [below.low, above.high];
    }).filter((q) => q.g.length > 0);
    rest.push(...whole);
  });
  const some = (l: Poly[]): Poly[] => l.filter((q) => q.g.length > 0), out: Prop = [part(join(...some(rest)), stone), part(join(...some(seam)), taken ? { c: k.shade, v: 0.1, top: 0, fade: [-0.4, 1.6, 0.4], surf: 'stone' } : { c: (f) => (f.g % 4 === 1 ? k.vein : k.ore), glow: k.glow, v: 0.12, top: 0.2, surf: 'metal' })];
  if (steps.length) out.push(part(join(...some(steps)), { c: k.shade, v: 0.08, top: 0.1, fade: [-0.4, 1.2, 0.55], surf: 'stone' }));
  const n = taken ? 11 : 4, rubble = Array.from({ length: n }, (): Poly => { const a = (r() - 0.5) * 2.2, d = 0.75 + r() * 0.6; return xf(rock(r, 0.06 + r() * (taken ? 0.11 : 0.07), { detail: 0, cuts: 4 }), { p: [Math.sin(a) * d, 0.04, Math.cos(a) * d], r: [r() * 3, r() * 3, 0] }); });
  out.push(part(join(...rubble), { c: taken ? k.shade : k.ore, v: 0.12, top: 0.2, surf: 'stone' }));
  return out;
}

// ── Timber ──
export type Bark = readonly [bark: string, wood: string, leaf: string, needle: boolean];
const BARK: Readonly<Record<string, Bark>> = { lark_ash: ['#75705c', '#c7a878', '#6f7a3c', false], ridge_fir: ['#6a4d3a', '#c79a62', '#3f5636', true], hedge_elm: ['#5c4c3a', '#a9764c', '#667438', false], ...FAR_BARK };
function trunk(r: Rnd, [bark, wood, leaf, fir]: Bark, taken: boolean): Prop {
  const z0 = -1.75, z1 = taken ? 0.35 : 1.85, rad = (z: number): number => 0.29 - (z - z0) * 0.03, bend = (z: number): number => 0.05 * Math.sin(z * 1.4), wobble = (x: number, y: number, z: number): V3 => { const a = Math.atan2(y - 0.27, x), k = 1 + 0.06 * Math.sin(a * 5 + z * 2) + 0.04 * Math.sin(a * 9 - z); return [x * k + bend(z), 0.27 + (y - 0.27) * k, z]; };
  const rings = Array.from({ length: 9 }, (_, i) => { const y = z0 + ((z1 - z0) * i) / 8; return { y, r: rad(y) }; }), log = (more: number, from: number, to: number): Poly => warp(xf(loft(from === z0 ? rings.map((q) => ({ ...q, r: q.r + more })) : [{ y: from, r: rad(from) + more }, { y: to, r: rad(to) + more }], { n: 11 }), { r: [Math.PI / 2, 0, 0], p: [0, 0.27, 0] }), wobble);
  const out: Prop = [part(log(0, z0, z1), { c: bark, v: 0.09, top: 0.16, surf: 'bark' })];
  // The end that has been cut is flat and bright, the one the wind broke is not.
  const face = (z: number, turn: number): Poly => warp(xf(loft([{ y: 0, r: rad(z) * 0.93 }, { y: 0.03, r: rad(z) * 0.9 }], { n: 11 }), { r: [turn, 0, 0], p: [0, 0.27, z] }), wobble), splinters = (z: number, dir: number, n: number): Poly[] => Array.from({ length: n }, (_, i): Poly => { const a = (i / n) * TAU + r(), q = rad(z) * (0.3 + 0.55 * r()); return xf(shard(r, 0.2 + r() * 0.26, 0.055, 4, 0.1), { r: [dir * (Math.PI / 2 + (r() - 0.5) * 0.3), 0, 0], p: [Math.cos(a) * q, 0.27 + Math.sin(a) * q, z] }); });
  out.push(part(join(face(z0, -Math.PI / 2), ...splinters(z0 + 0.06, -1, 7), ...(taken ? [face(z1, Math.PI / 2)] : [face(z1, Math.PI / 2), ...splinters(z1 - 0.04, 1, 6)])), { c: wood, v: 0.09, top: 0.12, surf: 'timber' }));
  const stub = (z: number, a: number, len: number): Poly => { const s = Math.sin(a), c = Math.cos(a); return tube([[s * 0.15, 0.27 + c * 0.15, z], [s * (0.3 + len * 0.4), 0.27 + c * (0.3 + len * 0.4), z + 0.12], [s * (0.3 + len), 0.27 + c * (0.3 + len), z + 0.3]], [0.075, 0.05, 0.022], 5); };
  out.push(part(join(...(taken ? [stub(-1.05, 0.7, 0.35), stub(-0.45, -0.9, 0.2)] : [stub(-1.05, 0.7, 0.5), stub(-0.3, -0.85, 0.75), stub(0.6, 0.45, 0.65), stub(1.2, -0.3, 0.55)])), { c: bark, v: 0.08, top: 0.14, surf: 'bark' }));
  if (!taken) out.push(part(join(clump(r, fir ? 'needle' as never : 'broadleaf', [-0.72, 0.78, 0.12], [0.34, 0.24, 0.34], 9, 0.34), clump(r, fir ? 'needle' as never : 'broadleaf', [0.5, 0.86, 1.02], [0.36, 0.26, 0.34], 9, 0.34)), { c: leaf, v: 0.16, top: 0.16, round: true }));
  else {
    out.push(part(join(...Array.from({ length: 16 }, (): Poly => { const a = r() * TAU, d = 0.25 + r() * 0.75; return xf(block(0.05 + r() * 0.07, 0.018, 0.1 + r() * 0.08, { bev: 0.006 }), { p: [Math.sin(a) * d, 0.02, z1 + 0.35 + Math.cos(a) * d * 0.8], r: [(r() - 0.5) * 0.6, r() * TAU, (r() - 0.5) * 0.6] }); })), { c: wood, v: 0.14, top: 0.16, surf: 'timber' }));
  }
  out.push(part(xf(loft([{ y: 0, rx: 0.42, rz: 1.8 }, { y: 0.09, rx: 0.3, rz: 1.62 }], { n: 12 }), { p: [0, -0.05, taken ? -0.7 : 0] }), { c: '#5d6238', v: 0.12, top: 0.14, surf: 'moss' }));
  return out;
}

// ── What grows ──
const sway: Paint['sway'] = (_x, y) => Math.max(0, y) * 0.1;
/** Tall, square, in fours, and nobody touches it twice. */
function nettles(r: Rnd, taken: boolean): Prop {
  const stems: Poly[] = [], leaves: Poly[] = [], tips: Poly[] = [];
  for (let i = 0; i < 19; i++) {
    const a = i * 2.4, d = 0.16 + 0.66 * Math.sqrt(i / 19), x = Math.sin(a) * d * 1.15, z = Math.cos(a) * d * 0.85, spared = i > 16, h = taken && !spared ? 0.1 + r() * 0.1 : 0.62 + r() * 0.42, lx = (r() - 0.5) * 0.24, lz = (r() - 0.5) * 0.24;
    stems.push(tube([[x, 0, z], [x + lx * 0.4, h * 0.55, z + lz * 0.4], [x + lx, h, z + lz]], [0.022, 0.018, 0.009], 4));
    if (taken && !spared) continue;
    for (let k = 1; k < 6; k++) for (const s of [0, Math.PI]) { const t = k / 6, turn = a + s + (k % 2) * 1.571, size = 0.25 - t * 0.13; leaves.push(xf(warp(block(size * 0.52, 0.012, size, { bev: 0.004 }), (px, py, pz) => { const u = pz / size + 0.5; return [px * Math.sin(Math.min(1, u * 1.15 + 0.12) * Math.PI) * 1.2, py - u * u * size * 0.5, pz + size * 0.5]; }), { p: [x + lx * t, h * (0.2 + t * 0.78), z + lz * t], r: [-0.2, turn, 0] })); }
    tips.push(xf(loft([{ y: 0, r: 0.03 }, { y: 0.07, r: 0.022 }, { y: 0.13, r: 0.004 }], { n: 5 }), { p: [x + lx, h - 0.02, z + lz] }));
  }
  const out: Prop = [part(join(...stems), { c: '#6d6f42', v: 0.08, sway })];
  if (leaves.length) out.push(part(join(...leaves), { c: (f) => (f.g % 4 ? '#4f6b36' : '#5f7c40'), v: 0.14, top: 0.18, sway }), part(join(...tips), { c: '#8c9a62', v: 0.1, sway }));
  if (taken) out.push(part(join(...Array.from({ length: 7 }, (_, i): Poly => { const a = i * 1.7; return tube([[Math.sin(a) * 0.3, 0.02, Math.cos(a) * 0.3], [Math.sin(a) * 0.55, 0.04, Math.cos(a) * 0.5], [Math.sin(a + 0.4) * 0.8, 0.015, Math.cos(a + 0.4) * 0.7]], [0.016, 0.014, 0.008], 4); })), { c: '#7d7a4a', v: 0.12 }));
  return out;
}
/** What of the far countries grows, by what it is most like. `stalk`: like flax, `reed`: tall, with a brown head on every third, `tuft`: white stuff on short stems, `thorn`: wool on a bush. */
export interface Growth { like: 'stalk' | 'reed' | 'tuft' | 'thorn'; stem: string; head: string; pod: string; h: number; glow: number }
const FLAX: Growth = { like: 'stalk', stem: '#8a9560', head: '#6f8fd0', pod: '#b59a5a', h: 1, glow: 0.1 };
/** Thin as thread, and blue on top. */
function stalks(r: Rnd, taken: boolean, g: Growth = FLAX): Prop {
  const stems: Poly[] = [], heads: Poly[] = [], pods: Poly[] = [];
  for (let i = 0; i < 34; i++) {
    const a = i * 2.4, d = 0.78 * Math.sqrt((i + 0.5) / 34), x = Math.sin(a) * d * 1.1, z = Math.cos(a) * d * 0.9, spared = i > 30, h = taken && !spared ? 0.08 + r() * 0.07 : (0.62 + r() * 0.26) * g.h, lx = (r() - 0.5) * 0.3 + 0.08, lz = (r() - 0.5) * 0.3;
    stems.push(tube([[x, 0, z], [x + lx * 0.35, h * 0.6, z + lz * 0.35], [x + lx, h, z + lz]], [0.011, 0.01, 0.006], 3));
    if (taken && !spared) continue;
    if (g.like === 'reed') { if (i % 3 === 0) heads.push(xf(loft([{ y: -0.13, r: 0.012 }, { y: -0.1, r: 0.032 }, { y: 0.08, r: 0.03 }, { y: 0.13, r: 0.006 }], { n: 6 }), { p: [x + lx, h, z + lz] })); else pods.push(xf(shard(r, 0.34, 0.022, 3, 0.05), { p: [x + lx * 0.5, h * 0.55, z + lz * 0.5], r: [0.3, i, 0.25] })); }
    else if (g.like === 'tuft') { if (i % 2) heads.push(xf(rock(r, 0.06 + r() * 0.03, { detail: 1, cuts: 0, rough: 0.16 }), { p: [x + lx, h, z + lz] })); else pods.push(xf(rock(r, 0.03, { detail: 0, cuts: 0 }), { p: [x + lx, h - 0.02, z + lz] })); }
    else if (i % 3) heads.push(...[0, 1, 2, 3, 4].map((k): Poly => xf(block(0.05, 0.01, 0.075, { bev: 0.004 }), { p: [x + lx + Math.sin(k * 1.257) * 0.04, h + 0.012, z + lz + Math.cos(k * 1.257) * 0.04], r: [-0.45, k * 1.257, 0] }))); else pods.push(xf(rock(r, 0.035, { detail: 0, cuts: 0 }), { p: [x + lx, h, z + lz] }));
  }
  const out: Prop = [part(join(...stems), { c: g.stem, v: 0.1, sway })];
  if (heads.length) out.push(part(join(...heads), { c: g.head, v: 0.1, top: 0.2, glow: g.glow, sway }), part(join(...pods), { c: g.pod, v: 0.1, sway }));
  return out;
}
/** A thorn that every sheep in the parish has been past. */
function woolThorn(r: Rnd, taken: boolean, g: Growth = { like: 'thorn', stem: '#6a7a42', head: '#e6e0cf', pod: '#5a4a3c', h: 1, glow: 0 }): Prop {
  const twigs: Poly[] = [], tufts: Poly[] = [], thorns: Poly[] = [];
  for (let i = 0; i < 11; i++) {
    const a = i * 0.6 + r() * 0.4, d = 0.5 + r() * 0.42, h = 0.55 + r() * 0.5, x = Math.sin(a) * d, z = Math.cos(a) * d;
    twigs.push(tube([[0, -0.1, 0], [x * 0.35, h * 0.62, z * 0.35], [x * 0.8, h, z * 0.8], [x * 1.25, h * 0.72, z * 1.25]], [0.05, 0.035, 0.022, 0.008], 4));
    for (let k = 0; k < 3; k++) thorns.push(xf(shard(r, 0.11, 0.012, 3, 0), { p: [x * (0.5 + k * 0.25), h * (0.8 + (k === 1 ? 0.2 : 0)), z * (0.5 + k * 0.25)], r: [r() * 2, a + k, 0.8] }));
    if (!taken || i % 5 === 0) for (let k = 0; k < (taken ? 1 : 3); k++) tufts.push(xf(rock(r, 0.055 + r() * 0.055, { detail: 1, cuts: 0, rough: 0.16 }), { s: [1.15, 0.75, 1], p: [x * (0.62 + k * 0.24) + (r() - 0.5) * 0.08, h * (0.92 - k * 0.1) + (r() - 0.5) * 0.07, z * (0.62 + k * 0.24)] }));
  }
  return [part(join(...twigs, ...thorns), { c: g.pod, v: 0.1, top: 0.12, surf: 'bark' }), part(clump(r, 'broadleaf', [0, 0.52, 0], [0.62, 0.34, 0.62], 20, 0.3), { c: g.stem, v: 0.18, top: 0.18, round: [0, 0.4, 0] }), part(join(...tufts), { c: g.head, v: 0.05, top: 0.14, sway: () => 0.02 })];
}

export function nodeProp(m: MaterialDef, seed: number, taken: boolean): Prop {
  const r = mulberry32(seed % 7 + 3);
  switch (m.family) {
    case 'metal': return outcrop(r, ROCKS[m.id] ?? ROCKS.candle_iron!, taken);
    case 'timber': return trunk(r, BARK[m.id] ?? BARK.lark_ash!, taken);
    default: { const g = FAR_GROWTH[m.id]; return m.id === 'nettle' ? nettles(r, taken) : m.id === 'down_wool' ? woolThorn(r, taken) : g?.like === 'thorn' ? woolThorn(r, taken, g) : stalks(r, taken, g); }
  }
}
/** Of a tree that stands (metres of trunk: 1, scaled by whoever puts it up): the ring somebody has cut round it, so that one sees which of them can be had; and what is left of it. */
export function treeProp(m: MaterialDef, taken: boolean): Prop {
  const r = mulberry32(7), [bark, wood] = BARK[m.id] ?? BARK.lark_ash!;
  if (!taken) return [part(loft([{ y: 1.14, r: 0.86 }, { y: 1.16, r: 0.97 }, { y: 1.29, r: 0.95 }, { y: 1.31, r: 0.84 }], { n: 9 }), { c: wood, v: 0.1, top: 0.1, surf: 'timber' })];
  const chips = Array.from({ length: 14 }, (): Poly => { const a = r() * TAU, d = 1.3 + r() * 1.6; return xf(block(0.14 + r() * 0.16, 0.02, 0.24 + r() * 0.2, { bev: 0.006 }), { p: [Math.sin(a) * d, 0.07, Math.cos(a) * d], r: [(r() - 0.5) * 0.4, r() * TAU, (r() - 0.5) * 0.4] }); });
  return [
    part(loft([{ y: 0, r: 1.5 }, { y: 0.16, r: 1.14 }, { y: 0.42, r: 1 }, { y: 0.6, r: 0.97 }], { n: 11 }), { c: bark, v: 0.1, top: 0.14, surf: 'bark' }),
    part(xf(loft([{ y: 0, r: 0.93 }, { y: 0.05, r: 0.86 }], { n: 11 }), { p: [0, 0.58, 0], r: [0.05, 0, 0.04] }), { c: wood, v: 0.1, top: 0.14, surf: 'timber' }),
    part(join(...chips), { c: wood, v: 0.14, top: 0.1 }),
  ];
}
/** So many of each, so that two beside each other are not twins. */
export const VARIANTS = 3;
/** Larger than life, as everything one is meant to find: a vein has to be seen from the road. */
export const LARGE: Readonly<Record<string, number>> = { metal: 1.32, timber: 1.12, fibre: 1.22, herb: 1.2 };
