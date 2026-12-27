import { mixLay, type Lay } from '../mesh.ts';
import { clamp, dice, rolls } from './dice.ts';
import type { V3 } from './field.ts';
import { ashlar, course, pierced, trimmed, type Opening, type Stone } from './gothic.ts';
import type { Mason } from './mason.ts';

/** What people have laid down to walk on: slabs that have sunk and split, steps where it is steep, walls that keep one from the edge, bridges. */
const L: Lay = { r: 0, g: 0, b: 0, surf: 'stone' };
export type Line = readonly (readonly [x: number, z: number])[];
export interface Stride { x: number; z: number; dx: number; dz: number; s: number }
/** A line with its bends taken round, a point every `gap` metres; how far along, and which way it goes there. */
export function walked(line: Line, gap: number): Stride[] {
  const p: [number, number][] = [], n = line.length, at = (i: number): readonly [number, number] => line[Math.max(0, Math.min(n - 1, i))]!;
  for (let i = 0; i + 1 < n; i++) for (let k = 0; k < 12; k++) { const t = k / 12, a = at(i - 1), b = at(i), c = at(i + 1), d = at(i + 2), f = (q: 0 | 1): number => 0.5 * (2 * b[q] + (c[q] - a[q]) * t + (2 * a[q] - 5 * b[q] + 4 * c[q] - d[q]) * t * t + (3 * b[q] - a[q] - 3 * c[q] + d[q]) * t ** 3); p.push([f(0), f(1)]); }
  p.push([...at(n - 1)] as [number, number]);
  const out: Stride[] = []; let s = 0, next = 0;
  for (let i = 0; i + 1 < p.length; i++) { const a = p[i]!, b = p[i + 1]!, l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1e-6, dx = (b[0] - a[0]) / l, dz = (b[1] - a[1]) / l; while (next <= s + l) { const t = (next - s) / l; out.push({ x: a[0] + (b[0] - a[0]) * t, z: a[1] + (b[1] - a[1]) * t, dx, dz, s: next }); next += gap; } s += l; }
  return out;
}
export interface PaveKind { stone: Stone; /** How much of it is still there. */ keep: number; /** Metres across a slab. */ slab: number; seed: number }
/** A street or a stair along a line. Where the ground climbs, slabs lie level and become steps whose middles are on the slope one walks on. */
export function pave(m: Mason, line: Line, half: number | ((s: number) => number), h: (x: number, z: number) => number, k: PaveKind): void {
  const fine = walked(line, 0.1), wide = typeof half === 'number' ? (): number => half : half; let i = 0, row = 0;
  while (i < fine.length - 4) {
    const a = fine[i]!, ahead = fine[Math.min(fine.length - 1, i + 12)]!, slope = (h(ahead.x, ahead.z) - h(a.x, a.z)) / Math.max(0.1, ahead.s - a.s), steep = Math.abs(slope) > 0.13, run = steep ? clamp(0.19 / Math.abs(slope), 0.34, 1.2) : k.slab * (0.8 + 0.5 * dice(row, 3, k.seed)), j = Math.min(fine.length - 1, i + Math.max(3, Math.round(run / 0.1))), b = fine[j]!, w = wide(a.s);
    let t = -w - (steep ? 0 : dice(row, 1, k.seed) * 0.5), c = 0;
    const level = h((a.x + b.x) / 2, (a.z + b.z) / 2);
    while (t < w - 0.2) {
      const q = dice(row, c, k.seed, 2), across = (steep ? 1.1 : k.slab) * (0.7 + 0.7 * q), e = Math.min(w + 0.1 + 0.3 * dice(row, 8, k.seed), t + across), edge = clamp((Math.max(Math.abs(t), Math.abs(e)) - w * 0.55) / (w * 0.45)), gone = dice(row, c, k.seed, 5) > k.keep + 0.12 - edge * edge * (1 - k.keep);
      if (!gone) {
        const g = 0.028, at = (u: Stride, v: number, dy: number): V3 => { const x = u.x - u.dz * v, z = u.z + u.dx * v; return [x, (steep ? level : h(x, z)) + dy, z]; }, up = 0.035 + (q - 0.6) * 0.035, tip = (dice(row, c, k.seed, 6) - 0.5) * (steep ? 0.02 : 0.05), back = { ...b, x: b.x - b.dx * g, z: b.z - b.dz * g }, near = { ...a, x: a.x + a.dx * g, z: a.z + a.dz * g };
        const lay = mixLay(k.stone.pale, k.stone.dark, 0.2 + 0.7 * q, 0.82 + 0.3 * dice(row, c, k.seed, 7), 'stone', L), A = at(near, t + g, up + tip), B = at(near, e - g, up - tip), C = at(back, e - g, up + tip * 0.6), D = at(back, t + g, up);
        m.quad(A, B, C, D, lay, { pane: 9 });
        const drop = steep ? Math.abs(slope) * run + 0.14 : 0.16, low = (p: V3): V3 => [p[0], p[1] - drop, p[2]], dim = { k: [0.6, 0.6, 1, 1] as const, pane: 9 };
        if (!steep || slope > 0) m.quad(low(A), low(B), B, A, lay, dim); if (!steep || slope < 0) m.quad(low(C), low(D), D, C, lay, dim);
        if (edge > 0.6) { m.quad(low(B), low(C), C, B, lay, dim); m.quad(low(D), low(A), A, D, lay, dim); }
      }
      t = e; c++;
    }
    i = j; row++;
  }
}
/** A low wall beside a way: `off` metres to the right of the line, with stretches that have gone over the edge. */
export function parapet(m: Mason, line: Line, off: number, h: (x: number, z: number) => number, s: Stone, seed: number, tall = 1.05, keep = 0.72): void {
  const p = walked(line, 1.15);
  for (let i = 0; i + 1 < p.length; i++) {
    const a = p[i]!, b = p[i + 1]!, stands = dice(i >> 2, 3, seed) < keep, x = (a.x + b.x) / 2 - a.dz * off, z = (a.z + b.z) / 2 + a.dx * off, y = h(x, z), q = dice(i, 5, seed), yaw = Math.atan2(-a.dz, a.dx), up = stands ? tall - (q > 0.82 ? 0.35 : 0) : q > 0.55 ? 0.3 * q : 0;
    if (up <= 0) continue;
    m.at(x, y, z, yaw, () => { m.box(-0.6, -0.5, -0.24, 0.6, up * 0.8, 0.24, ashlar(s, i, seed), 'b'); if (stands) m.box(-0.62, up * 0.8, -0.31, 0.62, up, 0.31, trimmed(s, q), 'b'); if (stands && i % 5 === 0) { m.box(-0.36, -0.5, -0.4, 0.36, up + 0.4, 0.4, ashlar(s, i, 3), 'b'); m.box(-0.44, up + 0.4, -0.48, 0.44, up + 0.58, 0.48, trimmed(s, 0.2)); } });
  }
}
export interface BridgePlan { long: number; half: number; /** So far under the deck it ends. */ foot: number; arches: number; /** Which arch has fallen in (-1: none), and has somebody laid planks over the gap. */ fallen: number; planks: boolean; stone: Stone; seed: number }
/** A bridge along x from 0 to `long`, its deck at y = 0. */
export function bridge(m: Mason, p: BridgePlan): void {
  const { long, half, foot, stone: s, seed } = p, span = long / p.arches, pier = 1.5, r = rolls(seed), spring = Math.max(-foot * 0.62, -4.2);
  const lost = (x: number): boolean => { const t = x / span - p.fallen; return p.fallen >= 0 && t > 0.24 + 0.05 * Math.sin(x * 9) && t < 0.8; }, open = Array.from({ length: p.arches }, (_, i): Opening => ({ x: (i + 0.5) * span, half: span / 2 - pier, sill: -foot, spring, rise: Math.min(-spring - 0.7, (span / 2 - pier) * 0.95) }));
  for (const [z, yaw] of [[half, 0], [-half, Math.PI]] as const) m.at(yaw ? long : 0, 0, z, yaw, () => { for (const [i, o0] of open.entries()) {
    const o = yaw ? { ...o0, x: long - o0.x } : o0, x0 = o.x - span / 2, x1 = o.x + span / 2;
    if (i !== p.fallen) { pierced(m, x0, x1, -foot, 0, [o], half, s, { n: 7 }); course(m, x0, x1, -0.42, s, 0.42, 0.26); continue; }
    for (let k = 0; k < 14; k++) { const a = x0 + (span * k) / 14, b = a + span / 14, mid = (a + b) / 2; if (lost(yaw ? long - mid : mid)) continue; const low = Math.abs(mid - o.x) < o.half ? spring + o.rise * Math.sqrt(1 - ((mid - o.x) / o.half) ** 2) : -foot; m.quad([a, low - r() * 0.3, 0], [b, low - r() * 0.3, 0], [b, 0, 0], [a, 0, 0], ashlar(s, a, z)); m.quad([b, low, 0], [b, low, -half * 2], [b, 0, -half * 2], [b, 0, 0], ashlar(s, a, 4, 0.8)); m.quad([a, low, -half * 2], [a, low, 0], [a, 0, 0], [a, 0, -half * 2], ashlar(s, a, 4, 0.8)); }
  } });
  // Cutwaters: what the water has to go round.
  for (let i = 1; i < p.arches; i++) for (const e of [-1, 1]) { const x = i * span; m.round(x, e * half, [[1.5, -foot], [1.4, spring * 0.5], [0.1, spring * 0.18]], 4, ashlar(s, x, e), { flat: true }); }
  // The deck, slab by slab, and its walls.
  for (let x = 0; x < long; x += 1.05) { if (lost(x + 0.5)) continue; for (let c = 0; c < 3; c++) { const a = -half + (c * half * 2) / 3 + 0.03, b = a + (half * 2) / 3 - 0.06, q = dice(Math.round(x), c, seed); if (q > 0.95) continue; const y = 0.02 + q * 0.04; m.quad([x + 0.02, y, b], [x + 1.02, y, b], [x + 1.02, y, a], [x + 0.02, y, a], mixLay(s.pale, s.dark, q, 0.85 + 0.2 * q, 'stone', L)); }
    for (const e of [-1, 1]) if (dice(Math.floor(x / 4), e, seed, 3) > 0.22) { m.box(x, -0.1, e * half - 0.22, x + 1.05, 0.86, e * half + 0.22, ashlar(s, x, e), 'blr'); m.box(x - 0.02, 0.86, e * half - 0.3, x + 1.07, 1.06, e * half + 0.3, trimmed(s, dice(Math.round(x), 2, seed))); } }
  if (!p.planks || p.fallen < 0) return;
  const x0 = (p.fallen + 0.2) * span, x1 = (p.fallen + 0.84) * span, wood = (k = 1): Lay => mixLay('#6a5238', '#3f3022', r(), (0.85 + 0.3 * r()) * k, 'timber', L);
  for (const z of [-0.9, 0.9]) m.beam([x0 - 0.8, 0.02, z], [x1 + 0.8, 0.02, z], 0.26, 0.24, wood(0.8));
  for (let x = x0 - 0.5; x < x1 + 0.5; x += 0.42) if (r() > 0.08) m.fallen(x, 0.17, (r() - 0.5) * 0.2, 0.18, 0.035, 1.5 + 0.3 * r(), 0, (r() - 0.5) * 0.12, (r() - 0.5) * 0.04, wood());
  for (const x of [x0 - 0.6, x1 + 0.6]) for (const z of [-1.7, 1.7]) m.beam([x, -0.3, z], [x + 0.05, 1.3, z], 0.16, 0.16, wood(0.8));
}
