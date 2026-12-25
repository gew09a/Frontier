import type { Keep } from '../types.ts';
import { contHeight, contRoadDistance, contSites, waterAt } from '../../continent/index.ts';

/** The ground a settlement has to live with, sampled once: a square window of the land around its middle. */
export const STEP = 4;
export const HALF = 248;
const N = (HALF * 2) / STEP + 1;

/** Shallow: a stream or a wet foot, streets cross it on a bridge. No enum: the planter's thread reads these files without a compiler. */
export const Wet = { Dry: 0, Shallow: 1, Deep: 2 } as const;
export interface Ground {
  readonly cx: number; readonly cz: number; readonly n: number;
  /** Row by row. Under water: the bed. */
  readonly high: Float32Array;
  readonly wet: Uint8Array;
  /** Height of the water over a wet cell. */
  readonly level: Float32Array;
  /** Rise over run. */
  readonly grade: Float32Array;
  /** Metres to the edge of a road of the land, at most 40. */
  readonly road: Float32Array;
  /** Belongs to somebody else: a ruin, a dungeon door, a waystone. */
  readonly taken: Uint8Array;
  index(x: number, z: number): number;
  x(i: number): number; z(i: number): number;
}

/** What the land has put down that nobody builds over, and how much room it wants beyond its own. */
const ROOM = 6;

export function readGround(cx: number, cz: number, self: string, keeps: readonly Keep[] = []): Ground { for (const job = readSteps(cx, cz, self, keeps); ;) { const q = job.next(); if (q.done) return q.value; } }
/** The same in pieces. */
export function* readSteps(cx: number, cz: number, self: string, keeps: readonly Keep[] = []): Generator<undefined, Ground> {
  const n = N, size = n * n, high = new Float32Array(size), wet = new Uint8Array(size), level = new Float32Array(size), grade = new Float32Array(size), road = new Float32Array(size), taken = new Uint8Array(size);
  const X = (i: number) => cx - HALF + (i % n) * STEP, Z = (i: number) => cz - HALF + Math.floor(i / n) * STEP;
  for (let i = 0; i < size; i++) {
    if (i % 700 === 699) yield;
    const x = X(i), z = Z(i), w = waterAt(x, z);
    high[i] = contHeight(x, z);
    if (w && w.depth > 0.05) { wet[i] = w.depth > 1.6 || w.kind === 'lava' ? Wet.Deep : Wet.Shallow; level[i] = w.level; }
    road[i] = contRoadDistance(x, z);
  }
  yield;
  for (let r = 0; r < n; r++) for (let c = 0; c < n; c++) {
    const i = r * n + c, l = high[c > 0 ? i - 1 : i]!, e = high[c < n - 1 ? i + 1 : i]!, u = high[r > 0 ? i - n : i]!, d = high[r < n - 1 ? i + n : i]!;
    grade[i] = Math.hypot((e - l) / (c > 0 && c < n - 1 ? 2 * STEP : STEP), (d - u) / (r > 0 && r < n - 1 ? 2 * STEP : STEP));
  }
  for (const s of contSites()) {
    if (s.id === self || s.kind === 'founding' || s.kind === 'bridge' || Math.abs(s.x - cx) > HALF + 60 || Math.abs(s.z - cz) > HALF + 60) continue;
    const r = (s.kind === 'waystone' ? 5 : Math.min(s.r, 45)) + ROOM;
    for (let i = 0; i < size; i++) if ((X(i) - s.x) ** 2 + (Z(i) - s.z) ** 2 < r * r) taken[i] = 1;
  }
  for (const k of keeps) {
    const r = k.r + 2.5;
    for (let j = Math.floor((k.z - r - cz + HALF) / STEP); j <= Math.ceil((k.z + r - cz + HALF) / STEP); j++) for (let c = Math.floor((k.x - r - cx + HALF) / STEP); c <= Math.ceil((k.x + r - cx + HALF) / STEP); c++) {
      if (j < 0 || c < 0 || j >= n || c >= n) continue;
      const i = j * n + c;
      if ((X(i) - k.x) ** 2 + (Z(i) - k.z) ** 2 < r * r) taken[i] = 1;
    }
    // Smaller than the grid is wide: at least the point next to it.
    if (Math.abs(k.x - cx) < HALF && Math.abs(k.z - cz) < HALF) taken[Math.round((k.z - cz + HALF) / STEP) * n + Math.round((k.x - cx + HALF) / STEP)] = 1;
  }
  return {
    cx, cz, n, high, wet, level, grade, road, taken, x: X, z: Z,
    index: (x, z) => Math.max(0, Math.min(n - 1, Math.round((z - cz + HALF) / STEP))) * n + Math.max(0, Math.min(n - 1, Math.round((x - cx + HALF) / STEP))),
  };
}
export const inside = (g: Ground, x: number, z: number, margin = 6): boolean => Math.abs(x - g.cx) < HALF - margin && Math.abs(z - g.cz) < HALF - margin;

export interface Pt { x: number; z: number }
/** A box on the ground. `yaw` is where its front (+z) looks. */
export interface Rect extends Pt { hx: number; hz: number; yaw: number }

export const corner = (r: Rect, u: number, v: number): Pt => { const s = Math.sin(r.yaw), c = Math.cos(r.yaw), lx = u * r.hx, lz = v * r.hz; return { x: r.x + lx * c + lz * s, z: r.z - lx * s + lz * c }; };
/** Do two boxes overlap, with `gap` metres between them counted as overlap? */
export function overlaps(a: Rect, b: Rect, gap = 0): boolean {
  const dx = b.x - a.x, dz = b.z - a.z, reach = Math.hypot(a.hx, a.hz) + Math.hypot(b.hx, b.hz) + gap;
  if (dx * dx + dz * dz > reach * reach) return false;
  for (const [p, q] of [[a, b], [b, a]] as const) {
    const s = Math.sin(p.yaw), c = Math.cos(p.yaw), ds = Math.sin(q.yaw - p.yaw), dc = Math.cos(q.yaw - p.yaw), ex = q.x - p.x, ez = q.z - p.z;
    if (Math.abs(ex * c - ez * s) > p.hx + Math.abs(dc) * q.hx + Math.abs(ds) * q.hz + gap) return false;
    if (Math.abs(ex * s + ez * c) > p.hz + Math.abs(ds) * q.hx + Math.abs(dc) * q.hz + gap) return false;
  }
  return true;
}
/** Lowest and highest ground under a box, and under its front edge. */
export function groundUnder(r: Rect): { lo: number; hi: number; door: number } {
  let lo = Infinity, hi = -Infinity;
  for (const u of [-1, 0, 1]) for (const v of [-1, 0, 1]) { const p = corner(r, u, v), h = contHeight(p.x, p.z); lo = Math.min(lo, h); hi = Math.max(hi, h); }
  const d = corner(r, 0, 1);
  return { lo, hi, door: contHeight(d.x, d.z) };
}
export const wetAt = (x: number, z: number): boolean => { const w = waterAt(x, z); return w !== null && w.depth > 0.02; };
/** Closely enough that no brook runs through the kitchen: a point every metre and a half. */
export function isDry(r: Rect): boolean {
  const nu = Math.max(2, Math.ceil((r.hx * 2) / 1.5)), nv = Math.max(2, Math.ceil((r.hz * 2) / 1.5));
  for (let i = 0; i <= nu; i++) for (let j = 0; j <= nv; j++) { const p = corner(r, (i / nu) * 2 - 1, (j / nv) * 2 - 1); if (waterAt(p.x, p.z)) return false; }
  return true;
}

/** Boxes and lines by neighbourhood. */
export class Buckets<T> {
  private readonly map = new Map<number, T[]>();
  private readonly size: number;
  constructor(size: number) { this.size = size; }
  private key(c: number, r: number): number { return (c + 32768) * 65536 + r + 32768; }
  add(item: T, x: number, z: number, reach: number): void {
    const s = this.size;
    for (let c = Math.floor((x - reach) / s); c <= Math.floor((x + reach) / s); c++) for (let r = Math.floor((z - reach) / s); r <= Math.floor((z + reach) / s); r++) { const k = this.key(c, r), l = this.map.get(k); if (l) l.push(item); else this.map.set(k, [item]); }
  }
  near(x: number, z: number): readonly T[] { return this.map.get(this.key(Math.floor(x / this.size), Math.floor(z / this.size))) ?? NONE; }
}
const NONE: never[] = [];
