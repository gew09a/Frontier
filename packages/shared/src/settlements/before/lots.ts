import { atan2, hypot } from '../../exact.ts';
import { contRoadDistance } from '../../continent/index.ts';
import type { Rng } from '../../rng.ts';
import { Buckets, corner, groundUnder, inside, isDry, overlaps, type Pt, type Rect } from './ground.ts';
import { within, type Square } from './square.ts';
import { lengthOf, pointOn, type Net, type Street } from './streets.ts';

/** Ground that belongs to one house, or is kept for something everybody needs. */
export type LotKind = 'house' | 'wide' | 'long' | 's' | 'm' | 'l' | 'shore';
export interface Lot extends Rect {
  /** Never changes, whatever happens around it. The steward's buildings are saved with it. */
  name: string;
  kind: LotKind;
  /** First stage at which something stands here. */
  from: number;
  /** Metres to the square along the streets. */
  along: number;
  /** Lowest and highest ground on it, and the ground at the street. */
  lo: number; hi: number; door: number;
  seed: number;
  street: Street;
  /** How far along that street. */
  at: number;
}
interface Candidate { street: Street; side: 1 | -1; at: number; w: number; d: number; kind: LotKind; key: number }

/** Width and depth of the lots the steward builds on. */
export const CIVIC: Readonly<Record<'s' | 'm' | 'l' | 'shore', readonly [w: number, d: number]>> = { s: [9.5, 9], m: [15, 12.5], l: [16.5, 16], shore: [13, 11] };
/** From the edge of the street to the front of a lot. */
const VERGE = 0.9;
/** How much the ground may rise and fall under one of them. A house stands on a footing; a guildhall wants to be level. */
const ROLL: Readonly<Record<LotKind, number>> = { house: 3, wide: 3.2, long: 2.8, s: 2.4, m: 2.8, l: 3, shore: 3 };

export class Lots {
  readonly list: Lot[] = [];
  private readonly grid = new Buckets<Lot>(16);
  /** Nearest first. */
  private queue: Candidate[] = [];
  private readonly net: Net;
  private readonly square: Square;
  private readonly rng: Rng;
  constructor(net: Net, square: Square, rng: Rng) { this.net = net; this.square = square; this.rng = rng; }

  /** Cuts the sides of a new street into lots, wider and narrower, as they come. */
  front(s: Street): void {
    const len = lengthOf(s.points), { rng } = this, loop = s.points[0] === s.points[s.points.length - 1];
    for (const side of [1, -1] as const) {
      // The lane around the green has houses on its outer side only.
      if (loop && side === (turnsLeft(s.points) ? 1 : -1)) continue;
      for (let t = loop ? 1 : s.half + 2 + rng() * 3; t < len - 4; ) {
        const roll = rng(), kind: LotKind = roll < 0.5 ? 'wide' : roll < 0.9 ? 'house' : 'long', w = kind === 'wide' ? 12.6 + rng() * 1.6 : kind === 'house' ? 7.4 + rng() * 1.4 : 14 + rng() * 1.6, d = 10 + rng() * 3.5;
        this.queue.push({ street: s, side, at: t + w / 2, w, d, kind, key: this.distance(s, t + w / 2) + rng() * 12 });
        t += w + 0.5 + rng() * rng() * 3;
      }
    }
    this.queue.sort((a, b) => a.key - b.key);
  }
  /** Partly as the crow flies: a place fills up round its middle before it runs out along the road. */
  private distance(s: Street, at: number): number { const p = pointOn(s.points, at); return 0.72 * hypot(p.x - this.square.x, p.z - this.square.z) + 0.28 * (s.start + at); }
  /** How far out the next free lot lies. */
  get nextAt(): number { return this.queue[0]?.key ?? Infinity; }

  /** Builds up the nearest lot that is still there. False: it was none, but there may be others. */
  takeNext(from: number): Lot | null {
    const c = this.queue.shift();
    if (!c) return null;
    const r = this.boxAt(c, c.w, c.d), kind = c.kind;
    if (this.fits(r, ROLL[kind])) return this.keep(r, kind, from, c);
    // Too tight for that: a small house will do, a step to the side or further back.
    const small = kind === 'house' ? c.w - 0.6 : 7.4;
    for (const push of [0, 1.1]) for (const shift of [0, 2.2, -2.2]) { const at = { ...c, at: c.at + shift }, n = this.boxAt(at, small, 9.2, push); if (this.fits(n, ROLL.house)) return this.keep(n, 'house', from, at); }
    return null;
  }
  /** Goes along all streets once more: where a small house still fits, one can be built. Returns how many there may be. */
  infill(far: number): number {
    let n = 0;
    for (const s of this.net.streets) {
      if (s.start > far * 1.6) continue;
      const len = lengthOf(s.points), loop = s.points[0] === s.points[s.points.length - 1];
      for (const side of [1, -1] as const) {
        if (loop && side === (turnsLeft(s.points) ? 1 : -1)) continue;
        for (let at = 4.6 + (loop ? 0 : s.half); at < len - 3; at += 3.6) {
          const key = this.distance(s, at);
          if (key > far) continue;
          const c: Candidate = { street: s, side, at, w: 7.8, d: 9.2, kind: 'house', key };
          if (!this.fits(this.boxAt(c, 7.2, 9.2), ROLL.house)) continue;
          this.queue.push(c); n++; at += 4.4;
        }
      }
    }
    if (n > 0) this.queue.sort((a, b) => a.key - b.key);
    return n;
  }

  /** The best place for something of a given size: near the square, on level ground, at a street that is there by then. */
  reserve(kind: 's' | 'm' | 'l', from: number, o: { near?: number; far: number; at?: Pt }): Lot | null {
    const [w, d] = CIVIC[kind];
    let best: { r: Rect; c: Candidate; score: number } | null = null;
    for (const s of this.net.streets) {
      if (s.from > from || s.start > o.far) continue;
      const len = lengthOf(s.points), loop = s.points[0] === s.points[s.points.length - 1];
      for (const side of [1, -1] as const) {
        if (loop && side === (turnsLeft(s.points) ? 1 : -1)) continue;
        for (let at = w / 2 + 1; at < len - w / 2; at += 3) {
          const along = s.start + (loop ? 0 : at), c: Candidate = { street: s, side, at, w, d, kind, key: 0 };
          if (along > o.far || along < (o.near ?? 0)) continue;
          const r = this.boxAt(c, w, d), away = o.at ? hypot(r.x - o.at.x, r.z - o.at.z) * 2 : along;
          if (best && away >= best.score) continue;
          if (!this.fits(r, ROLL[kind])) continue;
          const score = away + spanOf(r) * 9;
          if (!best || score < best.score) best = { r, c, score };
        }
      }
    }
    return best ? this.keep(best.r, kind, from, best.c) : null;
  }

  private readonly counts = new Map<string, number>();
  private count(kind: string): number { const n = (this.counts.get(kind) ?? 0) + 1; this.counts.set(kind, n); return n; }
  private boxAt(c: Candidate, w: number, d: number, push = 0): Rect {
    // The chord of the bend, not its tangent, or corners would stand in the street.
    const { points } = c.street, a = pointOn(points, c.at - w * 0.4), b = pointOn(points, c.at + w * 0.4), m = pointOn(points, c.at), len = hypot(b.x - a.x, b.z - a.z) || 1, nx = (-(b.z - a.z) / len) * c.side, nz = ((b.x - a.x) / len) * c.side;
    const bulge = Math.max(0, (m.x - (a.x + b.x) / 2) * nx + (m.z - (a.z + b.z) / 2) * nz), off = c.street.half + VERGE + bulge + push + d / 2;
    return { x: m.x + nx * off, z: m.z + nz * off, hx: w / 2, hz: d / 2, yaw: atan2(-nx, -nz) };
  }
  fits(r: Rect, roll: number): boolean {
    const { net } = this, { g } = net;
    for (const u of [0, -1, 1]) for (const v of [0, -1, 1]) {
      const p = corner(r, u, v), i = g.index(p.x, p.z);
      if (!inside(g, p.x, p.z) || g.taken[i] || net.block[i] === 2 || g.wet[i] === 2 || within(this.square.rim, p.x, p.z)) return false;
    }
    if (this.crowded(r, 0.4)) return false;
    // Between the corners as well: a lane may run out right behind the house.
    for (let k = 0; k < 4; k++) for (const t of [-1, -0.5, 0, 0.5]) { const p = k === 0 ? corner(r, t, 1) : k === 1 ? corner(r, 1, -t) : k === 2 ? corner(r, -t, -1) : corner(r, -1, t); if (net.edge(p.x, p.z) < VERGE - 0.35 || (g.road[g.index(p.x, p.z)]! < 8 && contRoadDistance(p.x, p.z) < 0.4)) return false; }
    if (net.edge(r.x, r.z) < 2) return false;
    return spanOf(r) <= roll && isDry(r);
  }
  crowded(r: Rect, gap: number): boolean {
    for (const p of [r, corner(r, 1, 1), corner(r, -1, 1), corner(r, 1, -1), corner(r, -1, -1)]) for (const o of this.grid.near(p.x, p.z)) if (overlaps(o, r, gap)) return true;
    return false;
  }
  keep(r: Rect, kind: LotKind, from: number, c: { street: Street; at: number }): Lot {
    const { list, net } = this, g = groundUnder(r), named = kind === 'house' || kind === 'wide' || kind === 'long' ? 'h' : kind;
    const loop = c.street.points[0] === c.street.points[c.street.points.length - 1];
    const lot: Lot = { ...r, kind, from, along: c.street.start + (loop ? 0 : c.at), ...g, name: `${named}${this.count(named)}`, seed: Math.floor(this.rng() * 1e9), street: c.street, at: c.at };
    list.push(lot);
    this.grid.add(lot, r.x, r.z, hypot(r.hx, r.hz) + 1);
    // Nobody runs a street through a kitchen.
    for (let u = -1; u <= 1.001; u += 2 / Math.max(2, Math.ceil(r.hx / 1.6))) for (let v = -1; v <= 1.001; v += 2 / Math.max(2, Math.ceil(r.hz / 1.6))) { const p = corner(r, u, v); net.block[net.g.index(p.x, p.z)] = 1; }
    return lot;
  }
}
const spanOf = (r: Rect): number => { const g = groundUnder(r); return g.hi - g.lo; };
/** Which way round a loop runs. */
export const turnsLeft = (pts: readonly Pt[]): boolean => { let a = 0; for (let i = 1; i < pts.length; i++) a += pts[i - 1]!.x * pts[i]!.z - pts[i]!.x * pts[i - 1]!.z; return a > 0; };
