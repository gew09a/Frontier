import type { Rng } from '../../rng.ts';
import { Heap } from '../travel.ts';
import { Buckets, HALF, STEP, Wet, type Ground, type Pt } from './ground.ts';

/**
 * Streets. Nobody draws them: each one is the way people would walk from some place without a street to the
 * nearest one, taking the least trouble. So they bend with the slope, cross water where it is narrow, and
 * run into each other the way old streets do.
 */
export interface Street {
  /** `road`: one of the land's own roads where it runs through; it is there anyway. */
  kind: 'road' | 'main' | 'street' | 'lane';
  half: number;
  /** From where it leaves the net outwards. */
  points: Pt[];
  /** Metres from the square to its beginning, along the streets. */
  start: number;
  /** First stage at which it is there. */
  from: number;
  /** Stretches over water, as [from, to] along it. */
  bridges: [number, number][];
  /** Ends where this one ends: once both are there, they are one way through. */
  twin?: Street;
}
interface Piece { ax: number; az: number; bx: number; bz: number; half: number; street: Street }

export class Net {
  readonly streets: Street[] = [];
  private readonly pieces = new Buckets<Piece>(16);
  /** Metres to the nearest street, on the grid, up to what `stamp` reaches; and how far that street is from the square. */
  readonly near: Float32Array;
  readonly along: Float32Array;
  /** 1: something stands there. 2: the line of a wall. */
  readonly block: Uint8Array;
  readonly g: Ground;
  /** Why a path bends where there is no reason to: a wet corner, a stump, somebody's dog. 0.6 to 1.5. */
  private readonly whim: Float32Array;
  // Of the walk in progress. `seen` says which walk a value belongs to, so nothing has to be wiped.
  private readonly best: Float32Array;
  private readonly back: Int32Array;
  private readonly seen: Int32Array;
  private walk = 0;
  constructor(g: Ground, rng: Rng) {
    const size = g.n * g.n;
    this.g = g;
    this.near = new Float32Array(size).fill(1e3); this.along = new Float32Array(size).fill(1e3); this.block = new Uint8Array(size);
    this.best = new Float32Array(size); this.back = new Int32Array(size); this.seen = new Int32Array(size); this.whim = new Float32Array(size);
    const waves = Array.from({ length: 7 }, () => { const a = rng() * 6.283, l = 26 + rng() * 50; return { x: Math.sin(a) / l * 6.283, z: Math.cos(a) / l * 6.283, p: rng() * 6.283 }; });
    for (let i = 0; i < size; i++) { let v = 0; for (const w of waves) v += Math.sin(g.x(i) * w.x + g.z(i) * w.z + w.p); this.whim[i] = Math.max(0.55, 1 + v * 0.17); }
  }
  private reach(i: number): number { return this.seen[i] === this.walk ? this.best[i]! : Infinity; }
  private set(i: number, cost: number, from: number): void { this.seen[i] = this.walk; this.best[i] = cost; this.back[i] = from; }

  add(s: Street): void {
    this.streets.push(s);
    let at = s.start;
    for (let i = 1; i < s.points.length; i++) {
      const a = s.points[i - 1]!, b = s.points[i]!, len = Math.hypot(b.x - a.x, b.z - a.z);
      this.pieces.add({ ax: a.x, az: a.z, bx: b.x, bz: b.z, half: s.half, street: s }, (a.x + b.x) / 2, (a.z + b.z) / 2, len / 2 + 22);
      for (let k = 0, n = Math.max(1, Math.ceil(len / 4)); k <= n; k++) this.stamp(a.x + ((b.x - a.x) * k) / n, a.z + ((b.z - a.z) * k) / n, at + (len * k) / n);
      at += len;
    }
  }
  private stamp(x: number, z: number, along: number): void {
    const { g, near } = this, R = 36, px = x - g.cx + HALF, pz = z - g.cz + HALF, c0 = Math.max(0, Math.ceil((px - R) / STEP)), c1 = Math.min(g.n - 1, Math.floor((px + R) / STEP)), r0 = Math.max(0, Math.ceil((pz - R) / STEP)), r1 = Math.min(g.n - 1, Math.floor((pz + R) / STEP));
    for (let r = r0; r <= r1; r++) {
      const dz = r * STEP - pz, dz2 = dz * dz;
      for (let c = c0, i = r * g.n + c0; c <= c1; c++, i++) { const dx = c * STEP - px, d2 = dx * dx + dz2, was = near[i]!; if (d2 < was * was) { near[i] = Math.sqrt(d2); this.along[i] = along; } }
    }
  }
  /** Metres to a line, on the grid, up to `reach`. */
  around(line: readonly Pt[], reach: number): Float32Array {
    const { g } = this, out = new Float32Array(g.n * g.n).fill(1e3), w = Math.ceil(reach / STEP);
    for (const p of evenly(line, 6)) {
      const c = Math.round((p.x - g.cx + HALF) / STEP), r = Math.round((p.z - g.cz + HALF) / STEP);
      for (let dr = -w; dr <= w; dr++) for (let dc = -w; dc <= w; dc++) { if (c + dc < 0 || r + dr < 0 || c + dc >= g.n || r + dr >= g.n) continue; const i = (r + dr) * g.n + c + dc, d = Math.hypot(g.x(i) - p.x, g.z(i) - p.z); if (d < out[i]!) out[i] = d; }
    }
    return out;
  }
  /** Metres to the edge of the nearest street, up to some 20; negative on it. */
  edge(x: number, z: number): number {
    let best = 20;
    for (const p of this.pieces.near(x, z)) {
      const dx = p.bx - p.ax, dz = p.bz - p.az, t = Math.max(0, Math.min(1, ((x - p.ax) * dx + (z - p.az) * dz) / (dx * dx + dz * dz || 1)));
      best = Math.min(best, Math.hypot(x - p.ax - dx * t, z - p.az - dz * t) - p.half);
    }
    return best;
  }

  /** What a step onto cell `k` costs a street, or Infinity. */
  private price(i: number, k: number, m: number): number {
    const { g } = this;
    // Through a wall only where a street already goes: by the gate.
    if (this.block[k] || g.taken[k] || g.wet[k] === Wet.Deep) return Infinity;
    // A bridge is worth a long way round.
    if (g.wet[k]) return m * 9;
    const grade = Math.abs(g.high[k]! - g.high[i]!) / m;
    return grade > 0.62 ? Infinity : m * (this.whim[k]! + 46 * grade * grade + 1.6 * g.grade[k]!);
  }
  /** The easiest way from a point to the net, as a street would take it, or null. The result runs from the net outwards. */
  wayTo(from: Pt, o: { /** Avoid this line: for a second way out. */ shun?: Float32Array; most?: number } = {}): { points: Pt[]; cost: number; start: number } | null {
    const { g, near } = this, { n } = g, start = g.index(from.x, from.z), heap = new Heap(), most = o.most ?? 900;
    this.walk++;
    this.set(start, 0, -1);
    heap.push(start, 0);
    for (let i = heap.pop(); i >= 0; i = heap.pop()) {
      const d = heap.key;
      if (d > this.reach(i) + 1e-3) continue;
      if (near[i]! < STEP * 0.75) return { points: this.trace(i), cost: d, start: this.along[i]! };
      const c = i % n, r = (i - c) / n;
      for (const [dc, dr, len] of MOVES) {
        const nc = c + dc, nr = r + dr;
        if (nc < 1 || nr < 1 || nc >= n - 1 || nr >= n - 1) continue;
        const k = nr * n + nc;
        let cost = this.price(i, k, len * STEP);
        if (cost === Infinity) continue;
        // Two streets a few steps apart are one street too many.
        if (near[k]! < 13) cost *= 1.7;
        if (g.road[k]! < 1 && near[k]! > STEP) cost *= 0.7;
        if (o.shun) { const s = o.shun[k]!; if (s < 26) cost *= 1 + (26 - s) / 7; }
        const to = d + cost;
        if (to > most || to >= this.reach(k)) continue;
        this.set(k, to, i);
        heap.push(k, to);
      }
    }
    return null;
  }
  /** Walks from a point to everywhere within `radius`; then `costTo` and `pathFrom` answer for any cell. */
  flood(from: Pt, radius: number): { costTo(i: number): number; pathFrom(i: number): Pt[] } {
    const { g } = this, { n } = g, start = g.index(from.x, from.z), heap = new Heap();
    this.walk++;
    this.set(start, 0, -1);
    heap.push(start, 0);
    for (let i = heap.pop(); i >= 0; i = heap.pop()) {
      const d = heap.key;
      if (d > this.reach(i) + 1e-3) continue;
      const c = i % n, r = (i - c) / n;
      for (const [dc, dr, len] of MOVES) {
        const nc = c + dc, nr = r + dr, k = nr * n + nc;
        if (nc < 1 || nr < 1 || nc >= n - 1 || nr >= n - 1 || Math.hypot(g.x(k) - from.x, g.z(k) - from.z) > radius) continue;
        // The green itself is no obstacle to somebody who stands on it.
        const inside = this.block[k]; this.block[k] = 0;
        const to = d + this.price(i, k, len * STEP);
        this.block[k] = inside;
        if (to >= this.reach(k)) continue;
        this.set(k, to, i);
        heap.push(k, to);
      }
    }
    return { costTo: (i) => this.reach(i), pathFrom: (i) => this.steps(i).reverse() };
  }
  private steps(end: number): Pt[] {
    const out: Pt[] = [];
    for (let i = end; i >= 0; i = this.back[i]!) out.push({ x: this.g.x(i), z: this.g.z(i) });
    return out;
  }
  private trace(end: number): Pt[] {
    const raw = this.steps(end);
    // The first point sits on the grid; a street meets the other one on its middle line.
    raw[0] = this.onNet(raw[0]!);
    return softened(raw);
  }
  /** The nearest point on the middle of a street. */
  onNet(p: Pt): Pt {
    let best = Infinity, out = p;
    for (const q of this.pieces.near(p.x, p.z)) {
      const dx = q.bx - q.ax, dz = q.bz - q.az, t = Math.max(0, Math.min(1, ((p.x - q.ax) * dx + (p.z - q.az) * dz) / (dx * dx + dz * dz || 1))), x = q.ax + dx * t, z = q.az + dz * t, d = Math.hypot(p.x - x, p.z - z);
      if (d < best) { best = d; out = { x, z }; }
    }
    return out;
  }
}
/** Sixteen ways out of a cell, so that a street need not zigzag. */
const MOVES: readonly (readonly [number, number, number])[] = [
  [1, 0, 1], [-1, 0, 1], [0, 1, 1], [0, -1, 1], ...([[1, 1], [1, -1], [-1, 1], [-1, -1]] as const).map(([a, b]) => [a, b, Math.SQRT2] as const), ...([[1, 2], [2, 1], [-1, 2], [-2, 1], [1, -2], [2, -1], [-1, -2], [-2, -1]] as const).map(([a, b]) => [a, b, Math.sqrt(5)] as const),
];

/** A line without the corners of the grid: straightened where it only wavered, then rounded. */
export function softened(raw: readonly Pt[]): Pt[] {
  let pts = simplify(raw, 1.7);
  for (let t = 0; t < 2 && pts.length > 2; t++) {
    const next: Pt[] = [pts[0]!];
    for (let i = 0; i < pts.length - 1; i++) {
      const a = pts[i]!, b = pts[i + 1]!;
      if (i > 0) next.push({ x: a.x * 0.75 + b.x * 0.25, z: a.z * 0.75 + b.z * 0.25 });
      if (i < pts.length - 2) next.push({ x: a.x * 0.25 + b.x * 0.75, z: a.z * 0.25 + b.z * 0.75 });
    }
    next.push(pts[pts.length - 1]!);
    pts = next;
  }
  return pts;
}
export function simplify(pts: readonly Pt[], tolerance: number): Pt[] {
  if (pts.length < 3) return [...pts];
  const a = pts[0]!, b = pts[pts.length - 1]!, dx = b.x - a.x, dz = b.z - a.z, len = Math.hypot(dx, dz) || 1;
  let far = 0, at = 0;
  for (let i = 1; i < pts.length - 1; i++) { const d = Math.abs((pts[i]!.x - a.x) * dz - (pts[i]!.z - a.z) * dx) / len; if (d > far) { far = d; at = i; } }
  if (far <= tolerance) return [a, b];
  return [...simplify(pts.slice(0, at + 1), tolerance).slice(0, -1), ...simplify(pts.slice(at), tolerance)];
}
export const lengthOf = (pts: readonly Pt[]): number => { let l = 0; for (let i = 1; i < pts.length; i++) l += Math.hypot(pts[i]!.x - pts[i - 1]!.x, pts[i]!.z - pts[i - 1]!.z); return l; };
/** A point `at` metres along, and the direction there. */
export function pointOn(pts: readonly Pt[], at: number): Pt & { dx: number; dz: number } {
  let left = at;
  for (let i = 1; i < pts.length; i++) {
    const a = pts[i - 1]!, b = pts[i]!, len = Math.hypot(b.x - a.x, b.z - a.z);
    if (len > 1e-6 && (left <= len || i === pts.length - 1)) { const t = Math.max(0, Math.min(1, left / len)); return { x: a.x + (b.x - a.x) * t, z: a.z + (b.z - a.z) * t, dx: (b.x - a.x) / len, dz: (b.z - a.z) / len }; }
    left -= len;
  }
  const p = pts[0]!;
  return { ...p, dx: 0, dz: 1 };
}
/** Points every few metres, for whoever lays something along it. */
export function evenly(pts: readonly Pt[], gap: number): Pt[] {
  const len = lengthOf(pts), n = Math.max(1, Math.round(len / gap));
  return Array.from({ length: n + 1 }, (_, i) => { const p = pointOn(pts, (len * i) / n); return { x: p.x, z: p.z }; });
}
