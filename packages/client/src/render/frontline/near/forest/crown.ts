import type { TreeForm } from '@frontier/shared/frontline';
import type { Bough, Gap, Heap } from '../../../env/giants/crown.ts';
import { clamp01, dice, mix } from '../../../env/giants/skin.ts';
import { ringsOf } from '../../../env/giants/trunk.ts';

/**
 * The crown of a tree of the Giant Forest: boughs to both sides of every limb and a heap of leaves as large as a hill at the end of each, as the giants of the first world have it, but on whatever limbs her shape has: storeys with air between them, a table,
 * two heads, or a torn top with two living limbs. `held`: what she holds out into the room between her and the next, which is laid once for the whole forest (roofLaid.ts). `small`: with half of the boughs, for where nobody can count them.
 */
export function crownOf(f: TreeForm, small: boolean, held: readonly (readonly [x: number, y: number, z: number, r: number])[] = []): { heaps: Heap[]; boughs: Bough[] } {
  const heaps: Heap[] = [], boughs: Bough[] = [], { x: X, z: Z, high } = f.giant, v = high / 320, flat = f.tree.shape === 'tiers' ? 0.66 : f.tree.shape === 'spread' ? 0.74 : 1, big = f.tree.shape === 'broken' ? 1.25 : 1; let id = 0;
  const heap = (x: number, y: number, z: number, r: number): void => { id++; heaps.push({ x, y, z, r: r * v * big * (0.88 + 0.26 * dice(id * 3.3)), h: r * v * big * flat * (0.46 + 0.14 * dice(id * 5.9)), open: 1, id, roof: false }); };
  f.strands.forEach((s, n) => {
    if (f.dead.has(n)) return;
    const rings = ringsOf(f, s, s.leaves + 0.4, s.knots.length - 1, 4), l = rings.length - 1, tip = rings[l]!, out = Math.hypot(tip.x - X, tip.z - Z), far = Math.min(1, out / (110 * v)), MOST = small ? 5 : 8;
    heap(tip.x, tip.y + 3, tip.z, small ? 24 : 20);
    for (let b = 0; b < MOST; b++) {
      const m = mix(0.22, 0.92, (b + 0.5 * dice(n * 7 + b)) / (MOST - 0.5)), q = rings[Math.round(m * l)]!, side = b % 2 ? 1 : -1, turn = side * mix(1.2, 0.6, m) * (0.8 + 0.4 * dice(n * 3 + b * 5)), c = Math.cos(turn), d = Math.sin(turn), w = Math.hypot(q.tx, q.tz) || 1, dx = (q.tx * c + q.tz * d) / w, dz = (q.tz * c - q.tx * d) / w, long = mix(46, 27, m) * v * (0.8 + 0.45 * dice(n + b * 9)) * mix(0.75, 1, far), rise = mix(0.24, 0.6, dice(n * 5 + b * 2)) * long * flat;
      const ex = q.x + dx * long, ey = q.y + rise, ez = q.z + dz * long, r = Math.min(q.r * 0.62, 2.6 * v);
      boughs.push({ points: [{ x: q.x, y: q.y, z: q.z, r }, { x: q.x + dx * long * 0.45, y: q.y + rise * 0.28, z: q.z + dz * long * 0.45, r: r * 0.66 }, { x: ex, y: ey, z: ez, r: r * 0.2 }] });
      heap(ex, ey + 2, ez, mix(25, 16, m) * (small ? 1.25 : 1) * (0.72 + 0.5 * dice(n * 13 + b * 7))); if (b % 3 === 1) heap(q.x + dx * long * 0.4, q.y + rise * 0.5 + 12 * v * flat, q.z + dz * long * 0.4, 17);
    }
  });
  // What closes her at the top, over each of her heads.
  const [wide, dome, many] = f.top, N = small ? Math.ceil(many * 0.6) : many;
  for (const [h, [hx, hz]] of f.heads.entries()) for (let i = 0; i < Math.ceil(N / f.heads.length); i++) { const a = i * 2.4 + 0.4 + h * 1.7, t = Math.sqrt((i + 0.3) / Math.ceil(N / f.heads.length)), r = t * 100 * v * wide / Math.sqrt(f.heads.length); heap(X + f.tree.lean[0] + hx + Math.sin(a) * r, f.y + high - 14 * v - t * t * 58 * v * dome - 11 * v * dice(i * 3.7), Z + f.tree.lean[1] + hz + Math.cos(a) * r, (15 + 9 * dice(i * 5.1)) * (small ? 1.25 : 1) * Math.min(1, 0.7 + 0.4 * wide)); }
  // What she holds out to her neighbors. The nearer ones hang on a bough one sees: it goes up out of the trunk, bows over and comes down to them, with leaves from its middle on. The rest lie among the leaves of others.
  for (const [x, y, z, r] of held) {
    const add = (X_: number, Y_: number, Z_: number, R_: number): void => { id++; heaps.push({ x: X_, y: Y_, z: Z_, r: R_, h: R_ * (0.34 + 0.12 * dice(id * 5.9)), open: 1, id, roof: true }); }; add(x, y, z, r);
    const dx = x - X, dz = z - Z, d = Math.hypot(dx, dz) || 1; if (d > 165 || y - f.y > 0.62 * high) continue;
    const from = Math.max(f.y + high * 0.3, y - d * 0.30), out = Math.min(0.2 * f.giant.thick, 0.4 * d), R = 2.2 + d / 48, bend = (dice(x) - 0.5) * 0.5 * d, at = (t: number): { x: number; y: number; z: number; r: number } => { const w = Math.sin(t * Math.PI) * bend, m = mix(out / d, 1, t); return { x: X + dx * m + dz / d * w, y: mix(from, y, 1 - (1 - t) ** 1.8) + Math.sin(t * Math.PI) * 0.1 * d, z: Z + dz * m - dx / d * w, r: R * (1 - 0.74 * t) }; };
    const P = [0, 0.25, 0.5, 0.75, 1].map(at); boughs.push({ points: [P[0]!, P[1]!, P[2]!] }, { points: [P[2]!, P[3]!, P[4]!] }); const q = P[3]!; add(q.x, q.y + 4, q.z, r * 0.62);
  }
  for (const a of heaps) { let over = 0; for (const b of heaps) if (b !== a && b.y > a.y + 4) { const d = Math.hypot(a.x - b.x, a.z - b.z); over += clamp01(1 - d / (a.r + b.r) * 1.15); } a.open = Math.exp(-over * (a.roof ? 0.26 : 0.44)); }
  return { heaps, boughs };
}
export type { Gap };
