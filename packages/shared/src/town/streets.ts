import { atan2, cos, pow, sin } from '../exact.ts';
import type { Rng } from '../rng.ts';
import { hypot, Grid, Line, evenly, far, mix, offPiece, rounded, seenFrom, toRim, turnOf, type Pt } from './shape.ts';
import type { Market, Steps, Street, StreetKind, TownInput, TownLand, TownStage } from './types.ts';

/**
 * Streets first, but nobody has planned them. The roads that come in run on through the place the way feet have worn them, never
 * straight and never of one width, and where they meet people have left the ground open: the green, which is the market place
 * once there is a town round it. In a village a few lanes lead from there to the church, the mill and the fields, and that is all.
 * In a town another lane runs behind the gardens, so that the cart with the dung need not go through the house, and side
 * streets lead there like the rungs of a crooked ladder.
 */

/** How far out there are streets, by stage. */
export const REACH: readonly number[] = [0, 10, 18, 46, 78, 76, 110, 150];
/** Half the width where it is narrowest, and how much wider it gets. In a city ground is dear, and nobody gives a hand's breadth of it to the street. */
const WIDTH = (kind: StreetKind, most: TownStage): readonly [half: number, more: number] => (kind === 'main' ? (most >= 6 ? [2.05, 0.75] : most === 5 ? [2, 0.95] : [1.5, 0.9]) : kind === 'side' ? (most >= 6 ? [1.4, 0.55] : [1.45, 0.7]) : [1.15, 0.55]);
/** Half its width so many metres along. */
export function halfAt(s: Pick<Street, 'id' | 'half' | 'more' | 'skip'>, along: number): number { const at = along + (s.skip ?? 0); return s.half + s.more * (0.5 + 0.29 * sin(at * 0.097 + s.id * 1.7) + 0.21 * sin(at * 0.243 + s.id * 4.1)); }
/** From a street to the one behind it: two gardens back to back, or in a city two yards; and closer than this two never run beside each other. */
const BEHIND = (most: TownStage): number => (most >= 6 ? 34 : 47), LEAST = 24, LEAST_CITY = 17;
/** Length and greatest depth of the market place, by the stage it is laid out for. */
const MARKET: readonly (readonly [number, number])[] = [[0, 0], [14, 12], [16, 13], [26, 15], [33, 19], [46, 17], [56, 23], [66, 29]];
const STEP = 2;

interface Piece { a: Pt; b: Pt; street: Street; half: number }
/** The coarse grid of `Net`, and squares that divide it, or one of them would lie in two of its cells. */
const COARSE = 10, FINE = 2.5;
let SCRATCH = new Float64Array(256);
/** Of these pieces those that somebody within `R` metres of a spot can have nearest to him. More than nine is far enough for everybody. */
function sifted(l: Float64Array, x: number, z: number, R: number): Float64Array {
  const n = l.length / 6, off = SCRATCH.length < n ? (SCRATCH = new Float64Array(n * 2)) : SCRATCH; let least = 9, many = 0, at = 0;
  for (let q = 0; q < n; q++) {
    const o = q * 6, px = x - l[o]!, pz = z - l[o + 1]!, dx = l[o + 2]!, dz = l[o + 3]!, ll = l[o + 4]!; let t = ll > 0 ? (px * dx + pz * dz) / ll : 0; t = t < 0 ? 0 : t > 1 ? 1 : t;
    const ex = px - dx * t, ez = pz - dz * t, e = Math.sqrt(ex * ex + ez * ez) - l[o + 5]!; off[q] = e; if (e + R < least) least = e + R;
  }
  for (let q = 0; q < n; q++) if (off[q]! - R <= least + 1e-6) many++;
  if (many === n) return l; const out = new Float64Array(many * 6);
  for (let q = 0; q < n; q++) if (off[q]! - R <= least + 1e-6) for (let c = 0; c < 6; c++) out[at++] = l[q * 6 + c]!;
  return out;
}
/** All the streets there are so far, and how far it is to them. */
export class Net {
  readonly streets: Street[] = [];
  private readonly grid = new Grid<Piece>(COARSE);
  /** The land's own roads, a cart wide: mostly a street lies on them, and where none does nobody builds there either. */
  private readonly roads = new Grid<readonly [Pt, Pt, number]>(COARSE);
  readonly land: TownLand; readonly most: TownStage;
  constructor(land: TownLand, most: TownStage, mid: Pt) {
    this.land = land; this.most = most;
    for (const w of land.roads) if (w.points.some((p) => far(p, mid) < 260)) { const l = rounded(w.points, 1); for (let i = 1; i < l.length; i++) { const a = l[i - 1]!, b = l[i]!; if (far(a, mid) < 260) this.roads.add([a, b, w.half], Math.min(a.x, b.x) - 9, Math.min(a.z, b.z) - 9, Math.max(a.x, b.x) + 9, Math.max(a.z, b.z) + 9); } }
  }
  add(kind: StreetKind, points: readonly Pt[], from: TownStage, out: [boolean, boolean] = [false, false]): Street {
    const [half, more] = WIDTH(kind, this.most), s: Street = { id: this.streets.length, kind, line: new Line(points), half, more, from, out };
    this.streets.push(s); this.close.clear(); this.rough.clear(); const p = s.line.points, r = half + more + 9;
    for (let i = 1; i < p.length; i++) { const a = p[i - 1]!, b = p[i]!; this.grid.add({ a, b, street: s, half: halfAt(s, (s.line.at[i - 1]! + s.line.at[i]!) / 2) }, Math.min(a.x, b.x) - r, Math.min(a.z, b.z) - r, Math.max(a.x, b.x) + r, Math.max(a.z, b.z) + r); }
    return s;
  }
  /**
   * Squares, and in each only what can be the nearest somewhere in it: everything else has been compared once and for all. First of ten metres, out of
   * those of two and a half. Six numbers a piece: where it begins, how it runs, the square of its length, and half its width.
   */
  private readonly rough = new Map<number, Float64Array>(); private readonly close = new Map<number, Float64Array>();
  private around(i: number, k: number): Float64Array {
    const l = this.grid.at((i + 0.5) * COARSE, (k + 0.5) * COARSE), m = this.roads.at((i + 0.5) * COARSE, (k + 0.5) * COARSE), all = new Float64Array((l.length + m.length) * 6); let at = 0;
    const put = (a: Pt, b: Pt, half: number): void => { const dx = b.x - a.x, dz = b.z - a.z; all[at++] = a.x; all[at++] = a.z; all[at++] = dx; all[at++] = dz; all[at++] = dx * dx + dz * dz; all[at++] = half; };
    for (let q = 0; q < l.length; q++) put(l[q]!.a, l[q]!.b, l[q]!.half);
    for (let q = 0; q < m.length; q++) put(m[q]![0], m[q]![1], 1);
    const out = sifted(all, (i + 0.5) * COARSE, (k + 0.5) * COARSE, COARSE * 0.7072); this.rough.set((i + 32768) * 65536 + k + 32768, out); return out;
  }
  private nearby(i: number, k: number): Float64Array {
    const ci = Math.floor(i / 4), ck = Math.floor(k / 4), out = sifted(this.rough.get((ci + 32768) * 65536 + ck + 32768) ?? this.around(ci, ck), (i + 0.5) * FINE, (k + 0.5) * FINE, FINE * 0.7072);
    this.close.set((i + 32768) * 65536 + k + 32768, out); return out;
  }
  /** On one of the land's roads that has not become a street of ours: there it is still as wide as carts have made it. */
  onRoad(p: Pt): boolean {
    let on = false; const l = this.roads.at(p.x, p.z); for (let i = 0; i < l.length && !on; i++) { const [a, b, half] = l[i]!; on = offPiece(p.x, p.z, a, b) < half + 0.2; } if (!on) return false;
    const m = this.grid.at(p.x, p.z); for (let i = 0; i < m.length; i++) if (offPiece(p.x, p.z, m[i]!.a, m[i]!.b) - m[i]!.half < 4.5) return false; return true;
  }
  /** Metres to where the nearest street ends: negative on it. More than nine is far enough. */
  edge(p: Pt, but?: Street): number {
    const { x, z } = p; let d = 9;
    if (but) { const l = this.grid.at(x, z); for (let i = 0; i < l.length; i++) { const q = l[i]!; if (q.street === but) continue; const e = offPiece(x, z, q.a, q.b) - q.half; if (e < d) d = e; } return d; }
    const i = Math.floor(x / FINE), k = Math.floor(z / FINE), l = this.close.get((i + 32768) * 65536 + k + 32768) ?? this.nearby(i, k);
    for (let n = 0; n < l.length; n += 6) {
      const px = x - l[n]!, pz = z - l[n + 1]!, dx = l[n + 2]!, dz = l[n + 3]!, ll = l[n + 4]!; let t = ll > 0 ? (px * dx + pz * dz) / ll : 0; t = t < 0 ? 0 : t > 1 ? 1 : t;
      const ex = px - dx * t, ez = pz - dz * t, e = Math.sqrt(ex * ex + ez * ez) - l[n + 5]!; if (e < d) d = e;
    }
    return d;
  }
}

export interface Ways { net: Net; market: Market | null; /** The two or three that everybody comes in on. */ mains: readonly Street[] }

/** Water, here or so many metres away. */
const soaked = (land: TownLand, p: Pt, r: number): boolean => land.wet(p.x, p.z) || (r > 0 && [0, 1, 2, 3, 4, 5, 6, 7].some((i) => land.wet(p.x + sin(i * 0.785) * r, p.z + cos(i * 0.785) * r)));
/** Where the ways meet: not on the bank, but as far from it as boats, nets and baskets need. */
function dryFoot(o: Pt, land: TownLand): Pt {
  let p: Pt = { x: o.x, z: o.z }; for (let k = 0; k < 10; k++) { let dx = 0, dz = 0; for (let i = 0; i < 16; i++) for (const r of [2, 5, 8, 11]) { const a = i * 0.3927, x = sin(a), z = cos(a); if (land.wet(p.x + x * r, p.z + z * r)) { dx -= x * (13 - r); dz -= z * (13 - r); break; } } const l = hypot(dx, dz); if (l < 1) break; p = { x: p.x + (dx / l) * 1.8, z: p.z + (dz / l) * 1.8 }; }
  return p;
}

/** Nobody builds a stone's throw away from a road: if one comes by, the middle lies on it, and only if none does, wherever the ground is dry. */
export function rooted(o: TownInput, land: TownLand): TownInput {
  let best: Pt | null = null, d = 48;
  for (const w of land.roads) for (let i = 1; i < w.points.length; i++) {
    const a = w.points[i - 1]!, b = w.points[i]!; if (offPiece(o.x, o.z, a, b) > d) continue; if (offPiece(o.x, o.z, a, b) < 16) return o;
    for (let k = 0; k <= 4; k++) { const p = mix(a, b, k / 4), l = far(p, o); if (l < d && !soaked(land, p, 6) && !land.taken?.(p.x, p.z)) { d = l; best = { x: p.x, z: p.z }; } }
  }
  return { ...o, ...(best ?? dryFoot(o, land)) };
}

/** The land's roads where they pass, each from the middle outwards; what is missing people have trodden themselves. */
function* arms(o: TownInput, land: TownLand, reach: number, rng: Rng): Steps<{ points: Pt[]; road?: true }[]> {
  const mid = { x: o.x, z: o.z }, out: { points: Pt[]; road?: true }[] = [];
  let near: { p: Pt; d: number } | null = null;
  for (const road of land.roads) {
    if (road.points.length < 2 || !road.points.some((p) => far(p, mid) < reach + 80)) continue;
    const line = new Line(evenly(rounded(road.points, 1), 3)), at = line.near(mid);
    if (at.d > 16) { if (at.d < reach + 60 && (!near || at.d < near.d)) near = { p: line.on(at.s), d: at.d }; continue; }
    for (const way of [1, -1]) {
      const pts: Pt[] = []; for (let s = at.s; s >= 0 && s <= line.length && far(line.on(s), mid) < reach + 75; s += 3 * way) { const p = line.on(s); pts.push({ x: p.x, z: p.z }); }
      if (pts.length > 5) out.push({ points: pts, road: true });
    }
  }
  const angle = (a: { points: readonly Pt[] }): number => { const p = a.points[Math.min(a.points.length - 1, 9)]!, q = a.points[0]!; return atan2(p.x - q.x, p.z - q.z); };
  /** Out of town on one's own feet: whichever way is easiest, in the widest gap. */
  const tread = (a: number, most: number): Pt[] => {
    const pts: Pt[] = [mid]; let t = a, p: Pt = mid;
    for (let i = 0; i < most / 4; i++) {
      let best = t, worst = Infinity;
      for (const d of [0, 0.12, -0.12, 0.25, -0.25, 0.45, -0.45]) { const x = p.x + sin(t + d) * 9, z = p.z + cos(t + d) * 9, n = { x: p.x + sin(t + d) * 4.5, z: p.z + cos(t + d) * 4.5 }, w = (soaked(land, n, 4) ? 9 : 0) + (soaked(land, n, 0) ? 30 : 0) + Math.abs(land.height(x, z) - land.height(p.x, p.z)) * 1.4 + Math.abs(turnOf(t + d - a)) * 1.1 + Math.abs(d) + (land.wet(x, z) || land.taken?.(x, z) ? 30 : 0); if (w < worst) { worst = w; best = t + d; } }
      if (worst > 25) break;
      t = best; p = { x: p.x + sin(t) * 4, z: p.z + cos(t) * 4 }; pts.push(p);
    }
    return pts;
  };
  // Two that come in side by side are one long before they are here.
  for (let i = out.length - 1; i > 0; i--) if (out.slice(0, i).some((a) => Math.abs(turnOf(angle(a) - angle(out[i]!))) < 0.62)) out.splice(i, 1);
  if (out.length === 0) {
    // Nobody has built a road here: people go where it is easiest, along the brook, round the hill, and to where the next road is.
    const all: { points: Pt[]; t: number; long: number; to: number }[] = []; for (let i = 0; i < 14; i++) { yield; const t = o.yaw + (i / 14) * Math.PI * 2, points = tread(t, reach + 60); all.push({ points, t: points.length > 4 ? angle({ points }) : t, long: Math.min(points.length * 4, reach + 40), to: near ? cos(t - atan2(near.p.x - mid.x, near.p.z - mid.z)) * 14 : 0 }); }
    const ways = all.filter((w) => w.points.length > 4);
    let best: (typeof ways)[number][] = ways.slice(0, 1), most = -Infinity;
    for (const v of ways) for (const w of ways) { const apart = Math.abs(turnOf(v.t - w.t)), score = v.long + w.long + v.to - Math.max(0, 2.2 - apart) * 90; if (score > most && apart > 1.4) { most = score; best = [v, w]; } }
    out.push(...best.map((w) => ({ points: w.points })));
  }
  for (let want = (o.most >= 4 ? 3 : 2) - out.length; want > 0; want--) {
    const s = out.map((a) => turnOf(angle(a))).sort((a, b) => a - b); let at = o.yaw, wide = 0;
    s.forEach((a, i) => { const gap = (i + 1 < s.length ? s[i + 1]! : s[0]! + Math.PI * 2) - a; if (gap > wide) { wide = gap; at = a + gap / 2; } });
    yield; const p = tread(at, reach + 60); if (p.length < 8) break;
    out.push({ points: p });
  }
  return out;
}

/** The way a line runs that nobody has drawn: a little to one side, a little to the other. At its ends, and out where it is the land's road again, it is where it was. `straight`: metres before that on which it does not stray either, because one is meant to see the gate from there. */
function strayed(land: TownLand, points: readonly Pt[], by: number, mid: Pt | null, reach: number, rng: Rng, straight = 0): Pt[] {
  const line = new Line(evenly(points, STEP)), a = rng() * 6.28, b = rng() * 6.28, ease = (v: number): number => { const t = Math.max(0, Math.min(1, v)); return t * t * (3 - 2 * t); };
  const bent = line.points.map((p, i) => { const s = line.at[i]!, d = line.dir(s, 5), k = by * (sin(s * 0.083 + a) * 0.66 + sin(s * 0.19 + b) * 0.34) * (mid ? ease((reach + 6 - straight - far(p, mid)) / 22) : ease(s / 12) * ease((line.length - s) / 12)); return { x: p.x + d.uz * k, z: p.z - d.ux * k }; });
  return bent.map((p, i) => (soaked(land, p, 3) && !soaked(land, line.points[i]!, 0) ? line.points[i]! : p));
}

/** A road that crosses the market place on its way out begins behind it instead, at the back, where it leaves for the last time. */
function leaving(points: Pt[], m: Market | null): Pt[] {
  if (!m) return points; let last = -1; points.forEach((p, i) => { if (toRim(m.rim, p) < -3) last = i; }); if (last < 0 || last > points.length - 6) return points;
  const next = points[last + 1]!, from0 = m.sides.flat().reduce((a, b) => (far(b, next) < far(a, next) ? b : a)), start = mix(from0, m, 2.6 / Math.max(3, far(from0, m)));
  return evenly([start, ...points.slice(last + 1).filter((p) => toRim(m.rim, p) > 1.5)], STEP);
}

/**
 * What else comes by and is no street yet: the road at the back of the houses, and the one that joins ours before the gate. Carts have
 * driven there before there was a house, and they go on doing it.
 */
function passing(land: TownLand, net: Net, reach: number, wall: boolean, mid: Pt, market: Market | null): { points: Pt[]; out: [boolean, boolean]; from: TownStage }[] {
  const found: { points: Pt[]; out: [boolean, boolean]; from: TownStage }[] = []; type End = Pt & { from: TownStage };
  for (const road of land.roads) {
    if (road.points.length < 2 || !road.points.some((p) => far(p, mid) < reach + 80)) continue;
    /** A road that ends here has come to somebody: the last steps lead to the nearest street. */
    const home = (p: Pt): End | null => { if (far(p, mid) > reach) return null; let d = 30, q: End | null = null; for (const s of net.streets) { const n = s.line.near(p); if (n.d < d) { d = n.d; const c = s.line.on(n.s); q = { x: c.x, z: c.z, from: s.from }; } } return q; };
    const pts = evenly(rounded(road.points, 1), 3); let run: Pt[] = [], from: End | null = home(pts[0]!);
    /** The street this point is on already, or the market place; null where it is on none. */
    const on = (p: Pt): End | null => { let d = 4.6, q: End | null = null; for (const s of net.streets) { const n = s.line.near(p); if (n.d < d) { d = n.d; const c = s.line.on(n.s); q = { x: c.x, z: c.z, from: s.from }; } } return q ?? (market && toRim(market.rim, p) < 2 ? { ...p, from: 3 } : null); };
    const done = (to: End | null): void => { if (run.length > 2 && run.some((p) => far(p, mid) < reach + (wall ? 40 : 15))) found.push({ points: [...(from ? [from] : []), ...run, ...(to ? [to] : [])], out: [!from, !to], from: Math.max(3, from?.from ?? 3, to?.from ?? 3) as TownStage }); run = []; from = null; };
    for (const p of pts) { if (far(p, mid) > reach + 75) { done(null); continue; } const q = on(p); if (q) { done(q); from = q; } else run.push(p); }
    done(home(pts.at(-1)!));
  }
  return found;
}

export function* layWays(o: TownInput, land: TownLand, rng: Rng): Steps<Ways> {
  const reach = REACH[o.most]!, net = new Net(land, o.most, o), mid = { x: o.x, z: o.z }, all = yield* arms(o, land, reach, rng), [half, more] = WIDTH('main', o.most);
  /** How far feet have strayed from the line: never so far that the land's own road would run through somebody's hedge. */
  const strays = (...of: { road?: true }[]): number => Math.min(o.most >= 5 ? 2.3 : 2.9, of.some((a) => a.road) ? half + more * 0.2 - 0.3 : 9);
  /** In a city the last stretch before a gate runs as the road has always run: the gate is what one is meant to see at the end of it. */
  const avenue = o.most >= 6 ? 34 : 0;
  // The two that are most nearly one road are one street; the others end on it.
  let pair: [number, number] | null = null, straight = -1;
  const lead = (p: readonly Pt[]): number => { const q = p[Math.min(p.length - 1, 7)]!; return atan2(q.x - p[0]!.x, q.z - p[0]!.z); };
  all.forEach((a, i) => all.forEach((b, k) => { if (k <= i) return; const t = Math.abs(turnOf(lead(a.points) - lead(b.points))); if (t > straight) { straight = t; pair = [i, k]; } }));
  const mains: Street[] = [];
  if (pair) {
    const [i, k] = pair as [number, number], a = all[i]!, b = all[k]!;
    mains.push(net.add('main', strayed(land, rounded([...[...a.points].reverse().filter((_, n) => n % 3 === 0), ...b.points.filter((_, n) => n % 3 === 1)], 2), strays(a, b), mid, reach, rng, avenue), 3, [true, true]));
  } else if (all[0]) mains.push(net.add('main', strayed(land, all[0].points, strays(all[0]), mid, reach, rng, avenue), 3, [false, true]));
  yield; if (mains.length === 0) return { net, market: null, mains };
  const high = mains[0]!, market = o.most >= 3 ? marketAt(o, land, high, all.filter((_, i) => !(pair as [number, number] | null)?.includes(i)).map((a) => lead(a.points)), rng) : null;
  for (const [i, a] of all.entries()) {
    if ((pair as [number, number] | null)?.includes(i) || (!pair && i === 0)) continue;
    // It leaves from the back of the market place, if that lies on its side, or straight from the main street.
    const t = lead(a.points), pts = a.points.filter((_, n) => n % 3 === 0), wide = WIDTH('main', o.most)[0] + 1.5; let start: Pt = high.line.on(high.line.near(mid).s), skip = 1;
    if (market) {
      const c = cos(market.yaw + Math.PI), s = sin(market.yaw + Math.PI);
      if (sin(t) * s + cos(t) * c > 0.1) {
        const q = market.corners.reduce((m, p) => (sin(t) * (p.x - m.x) + cos(t) * (p.z - m.z) > 0 ? p : m)), l = far(q, market) || 1;
        start = mix(q, market, wide / l); const away = { x: q.x + s * 11, z: q.z + c * 11 };
        while (skip < pts.length && far(pts[skip]!, mid) < Math.max(far(away, mid) + 8, 20)) skip++;
        mains.push(net.add('main', leaving(strayed(land, rounded([start, { x: q.x + s, z: q.z + c }, away, ...pts.slice(skip)], 2), strays(a), mid, reach, rng, avenue), market), 4, [false, true])); continue;
      }
    }
    // Or from wherever on the street it has not far to go, on the side where there is no market.
    if (market) { const to = pts[Math.min(pts.length - 1, 5)]!, n = high.line.near(to); if (Math.abs(n.s - high.line.near(mid).s) < 45) start = high.line.on(n.s); while (skip < pts.length - 6 && (far(pts[skip + 1]!, to) > far(start, to) || toRim(market.rim, pts[skip + 1]!) < 6)) skip++; }
    mains.push(net.add('main', leaving(strayed(land, rounded([start, ...pts.slice(skip + 1)], 2), strays(a), mid, reach, rng, avenue), market), 4, [false, true]));
  }
  for (const q of passing(land, net, reach, o.wall !== null, mid, market)) net.add('main', strayed(land, rounded(q.points.filter((_, i, l) => i % 3 === 0 || i === l.length - 1), 2), strays({ road: true }), null, 0, rng), q.from, q.out);
  const ways = [...net.streets];
  const bad = (p: Pt): boolean => land.wet(p.x, p.z) || !!land.taken?.(p.x, p.z), steep = (p: Pt, q: Pt): boolean => Math.abs(land.height(p.x, p.z) - land.height(q.x, q.z)) / Math.max(0.5, far(p, q)) > 0.42;
  const sound = (l: readonly Pt[]): boolean => l.every((p, i) => !bad(p) && (i === 0 || !steep(p, l[i - 1]!)));

  // ── In a village: a few lanes to where people work ──
  if (o.most <= 4) {
    let want = o.most === 4 ? 4 : 2; let forded = false; const tries: { a: number; s: Street; at: number; side: number }[] = [];
    for (const s of mains) for (const side of [1, -1]) for (let at = 6; at < s.line.length - 6; at += 5) { const p = s.line.on(at), l = far(p, mid); if (l > 13 && l < reach * 0.72) tries.push({ a: rng() + Math.abs(l - reach * 0.36) * 0.03, s, at, side }); }
    // Where there is water, one of them goes through it: that is why there is a village here.
    const river = Array.from({ length: 40 }, (_, i) => land.wet(o.x + sin(i * 0.785) * (6 + (i >> 3) * 8), o.z + cos(i * 0.785) * (6 + (i >> 3) * 8))).some(Boolean); tries.sort((p, r) => p.a - r.a);
    for (const [q, first] of [...(river ? tries.map((t) => [t, true] as const) : []), ...tries.map((t) => [t, false] as const)]) {
      if (want === 0) break; if (first && forded) continue;
      const p = q.s.line.on(q.at), d = q.s.line.dir(q.at, 5), out = atan2(p.x - mid.x, p.z - mid.z); let t = atan2(d.uz * q.side, -d.ux * q.side); t += turnOf(out - t) * 0.22; const bow = (rng() - 0.5) * 0.022, pts: Pt[] = [{ x: p.x, z: p.z }], long = (o.most === 4 ? 56 : 42) + rng() * 18;
      for (let l = 0, at: Pt = p; l < long; l += STEP) { t += bow + sin(l * 0.16 + q.at) * 0.03; at = { x: at.x + sin(t) * STEP, z: at.z + cos(t) * STEP }; pts.push(at); }
      // Through the water it goes where that is not wide, once, and square across.
      const wetAt = pts.flatMap((r, i) => (land.wet(r.x, r.z) ? [i] : [])), ford = wetAt.length > 0 && !forded && wetAt.length <= 6 && wetAt.at(-1)! - wetAt[0]! < 6 && wetAt[0]! > 0 && pts.length - wetAt.at(-1)! > 9;
      if (first && !ford) continue;
      yield;
      if (!(ford ? pts.every((r) => !land.taken?.(r.x, r.z)) : sound(pts)) || pts.some((r, i) => (market && toRim(market.rim, r) < 7) || (i > 7 && net.edge(r) < 8.9) || (i > 12 && net.streets.some((o) => o.line.near(r).d < LEAST)))) continue;
      if (ford) forded = true;
      net.add('lane', pts, want >= 3 || o.most === 3 ? 3 : 4, [false, true]); want--;
    }
    return { net, market, mains };
  }

  // ── The streets behind, and those that lead there ──
  /** From one street over to another, not quite straight, if the ground lets it and no other is near. */
  const rung = (start: Pt, stop: Pt, most: number): Pt[] | null => {
    const l = far(start, stop); if (l > most || (market && Array.from({ length: 9 }, (_, n) => mix(start, stop, n / 8)).some((p) => toRim(market.rim, p) < 11))) return null;
    const bow = (rng() < 0.5 ? 1 : -1) * (2 + rng() * 4), nx = -(stop.z - start.z) / l, nz = (stop.x - start.x) / l, m = Math.ceil(l / STEP), pts = Array.from({ length: m + 1 }, (_, n) => { const p = mix(start, stop, n / m), w = sin((n / m) * Math.PI) * bow; return { x: p.x + nx * w, z: p.z + nz * w }; });
    return sound(pts) && !net.streets.some((q) => q.kind !== 'main' && q.line.near(pts[m >> 1]!).d < (o.most >= 6 ? LEAST_CITY : LEAST)) ? pts : null;
  };
  yield;
  // Every main street from the middle outwards, in order round the town: between two of them lies a quarter.
  const rays = mains.flatMap((street, i): Ray[] => {
    const { line } = street, at = i === 0 ? line.near(mid).s : 0, pts = line.points, cut = line.at.findIndex((l) => l > at);
    const outward = new Line([line.on(at), ...pts.slice(cut)]), inward = i === 0 && at > 20 ? new Line([line.on(at), ...pts.slice(0, cut).reverse()]) : null;
    return [outward, ...(inward ? [inward] : [])].map((l) => { const p = l.on(Math.min(l.length, 34)); return { line: l, street, a: atan2(p.x - mid.x, p.z - mid.z) }; });
  }).sort((a, b) => a.a - b.a);
  const toMains = (p: Pt): number => ways.reduce((d, m) => Math.min(d, m.line.near(p).d), Infinity);
  for (const [i, a] of rays.entries()) {
    yield; const b = rays[(i + 1) % rays.length]!; if (a === b) continue;
    const wide = i + 1 < rays.length ? b.a - a.a : b.a - a.a + Math.PI * 2, mine = market !== null && (() => { const t = atan2(market.x - mid.x, market.z - mid.z), k = turnOf(t - a.a); return (k < 0 ? k + Math.PI * 2 : k) < wide && toRim(market.rim, mid) < 30; })();
    /** Where one leaves a main street, by its distance from the middle: another one on the other side of it. */
    const stops = (shift: number): number[] => (o.most >= 6 ? STOPS_CITY : STOPS).map((d, k) => d + shift + (rng() - 0.5) * 4 + (k === 0 && mine ? 3 : 0)).filter((d, k) => (o.most >= 6 || o.most >= Math.max(4, k + 4)) && d < reach + 2);
    const sides = [{ ray: a, turn: 1, stops: stops(0) }, { ray: b, turn: -1, stops: stops(7) }], swing = rng() * 6.28;
    let before: { line: Line; street: Street }[] = [];
    for (let row = 1; row <= (o.most >= 7 ? 4 : o.most >= 6 ? 3 : 1); row++) {
      const deep = BEHIND(o.most) * row + (mine ? 6 : 0);
      /** At the same height as a point of the main street, so far behind it. */
      const behind = (side: (typeof sides)[number], d: number): Pt | null => { const p = side.ray.line.on(d), { ux, uz } = side.ray.line.dir(d, 6), w = deep + 3.6 * sin(d * 0.07 + swing + row) + 1.6 * sin(d * 0.17 + swing * 2), q = { x: p.x + uz * side.turn * w, z: p.z - ux * side.turn * w }; return toMains(q) > w - 3.5 ? q : null; };
      const legs = sides.map((side) => {
        const last = Math.min(side.ray.line.length - 2, (side.stops.at(-1) ?? 0) + 11), pts: { p: Pt; d: number }[] = [];
        for (let d = 0; d <= last; d += 4) { const q = behind(side, d); if (q) pts.push({ p: q, d }); }
        return pts;
      });
      const [la, lb] = legs as [{ p: Pt; d: number }[], { p: Pt; d: number }[]]; if (la.length + lb.length < 6) continue;
      // Round the outside of a bend the two do not meet by themselves.
      const inner: Pt[] = []; if (la[0] && lb[0] && far(la[0].p, lb[0].p) > 10) { const t0 = atan2(la[0].p.x - mid.x, la[0].p.z - mid.z), t1 = t0 + ((turnOf(atan2(lb[0].p.x - mid.x, lb[0].p.z - mid.z) - t0) + Math.PI * 2) % (Math.PI * 2)), n = Math.ceil(((t1 - t0) * deep) / 6); if (t1 - t0 < 4) for (let k = 1; k < n; k++) { const t = t0 + ((t1 - t0) * k) / n; inner.push({ x: mid.x + sin(t) * deep, z: mid.z + cos(t) * deep }); } }
      const whole = new Line(evenly(rounded([...[...la].reverse().map((q) => q.p), ...inner, ...lb.map((q) => q.p)].filter((_, k, l) => k % 2 === 0 || k === l.length - 1), 2), STEP));
      // The rungs of the ladder first: whatever lies between two of them is there when the outer one is.
      const rungs: { pts: Pt[]; at: number; from: TownStage }[] = [];
      for (const side of sides) for (const [k, d] of side.stops.entries()) {
        const since = (o.most >= 6 ? Math.max(row + 3, d < REACH[5]! - 26 ? 4 : d < REACH[5]! ? 5 : d < REACH[6]! - 4 ? 6 : 7) : Math.max(4, k + 4, row + 4 - (row === 1 && k === 0 ? 1 : 0))) as TownStage; if (since > o.most) continue;
        // Where it cannot leave because of the ground, the market or another one, it may a few paces on.
        for (const off of [0, 5, -5, 10, -9, 15, 20]) {
          const back = behind(side, d + off); if (!back || far(back, mid) > reach + 14 || whole.near(back).d > 6) continue;
          const end = whole.near(back), stop = whole.on(end.s), start = row === 1 ? side.ray.line.on(d + off) : before.map((q) => { const n = q.line.near({ x: back.x + (rng() - 0.5) * 18, z: back.z + (rng() - 0.5) * 18 }); return { ...q.line.on(n.s), d: n.d }; }).sort((p, q) => p.d - q.d)[0];
          const pts = start && rung(start, stop, deep + 30); if (!pts) continue;
          rungs.push({ pts, at: end.s, from: since }); break;
        }
      }
      yield;
      // One alone would lead to a dead end: some way on the street comes back to where it started from, wherever that is nearest.
      if (rungs.length === 1) {
        let best: (typeof rungs)[number] | null = null, least = deep + 34;
        for (let t = 2; t < whole.length; t += 4) {
          const stop = whole.on(t); if (Math.abs(t - rungs[0]!.at) < 28 || far(stop, mid) > reach + 16) continue;
          const start = (row === 1 ? mains.map((m) => m.line) : before.map((q) => q.line)).map((l) => { const n = l.near(stop); return { ...l.on(n.s), d: n.d }; }).sort((p, q) => p.d - q.d)[0]!;
          if (start.d >= least || start.d < 14) continue;
          const pts = rung(start, stop, least); if (pts) { best = { pts, at: t, from: Math.max(rungs[0]!.from, far(stop, mid) < REACH[5]! ? 5 : far(stop, mid) < REACH[6]! ? 6 : 7) as TownStage }; least = start.d; }
        }
        if (best) rungs.push(best);
      }
      if (rungs.length < 2) break;
      rungs.sort((p, q) => p.at - q.at);
      const laid: typeof before = [], links = rungs.slice(1).map((q, k) => {
        const p = rungs[k]!, pts = [whole.on(p.at), ...whole.points.filter((_, n) => whole.at[n]! > p.at + 1 && whole.at[n]! < q.at - 1), whole.on(q.at)].map(({ x, z }) => ({ x, z }));
        return q.at - p.at >= 6 && sound(pts) ? { pts, from: Math.max(p.from, q.from) as TownStage, l: q.at - p.at } : null;
      });
      // A side street behind which nothing goes on is none.
      rungs.forEach((q, k) => { if (links[k - 1] || links[k]) net.add('side', q.pts, q.from); });
      for (const q of links) if (q) { const street = net.add(row === 2 && o.most >= 6 ? 'side' : 'lane', strayed(land, q.pts, 1.2, null, 0, rng), q.from); laid.push({ line: street.line, street }); }
      if (laid.length === 0) break;
      before = laid;
    }
  }
  return { net, market, mains };
}
interface Ray { line: Line; street: Street; a: number }
/** How far from the middle side streets leave a main street. */
const STOPS = [31, 66, 101, 137], /** and in a city, where a corner is worth more than a garden. */ STOPS_CITY = [27, 51, 75, 99, 123, 145];

/**
 * Beside the main street, where the ground is most level and nobody else comes in. In a village it bulges out from the lane
 * like something that has been grazed into shape; in a town the street itself opens towards one end, because the houses
 * have come as close as the carts would let them.
 */
function marketAt(o: TownInput, land: TownLand, high: Street, others: readonly number[], rng: Rng): Market | null {
  const [w, d] = MARKET[o.most]!, { line } = high, mid = line.near(o).s, green = o.most <= 4, n = 12, b1 = rng() * 6.28, d0 = 2.2; let best: Market | null = null, worst = Infinity;
  const across = land.roads.flatMap((q) => (q.points.some((p) => far(p, o) < 90) ? evenly(q.points, 3).filter((p) => far(p, o) < 90 && line.near(p).d > 6) : []));
  for (const side of [1, -1]) for (const open of green ? [1] : [1, -1]) for (let m = -w * 0.7; m <= w * 0.7; m += w / 9) {
    const s0 = mid + m - w / 2; if (s0 < 8 || s0 + w > line.length - 8) continue;
    /** So far along the street, so far in from its edge. */
    const at = (t: number, v: number): Pt => { const s = s0 + w * t, p = line.on(s), q = line.dir(s, 7), off = halfAt(high, s) + v; return { x: p.x + q.uz * side * off, z: p.z - q.ux * side * off }; };
    const deep = (t: number): number => (green ? d * pow(Math.max(0, sin(Math.PI * pow(t, 0.82))), 0.62) * (1 + 0.09 * sin(t * 9 + b1)) : d0 + (d - d0) * pow(open > 0 ? t : 1 - t, 0.9) + 0.6 * sin(t * 7 + b1) * sin(Math.PI * t));
    let lo = Infinity, hi = -Infinity, wet = 0; for (let i = 0; i <= 6; i++) for (const v of [0, 0.5, 1]) { const p = at(i / 6, deep(i / 6) * v), h = land.height(p.x, p.z); lo = Math.min(lo, h); hi = Math.max(hi, h); if (land.wet(p.x, p.z) || land.taken?.(p.x, p.z)) wet++; }
    const c = at(0.5 + (green ? 0 : open * 0.17), d * 0.42), p0 = line.on(line.near(c).s), facing = atan2(c.x - p0.x, c.z - p0.z), score = (hi - lo) * 1.2 + Math.abs(m) * 0.12 + wet * 20 + (line.near(c).d < d * 0.3 || line.near(at(0.8, d * 0.6)).d < d * 0.3 || line.near(at(0.2, d * 0.6)).d < d * 0.3 ? 30 : 0) - others.reduce((q, t) => q + Math.max(0, cos(t - facing)) * 4, 0) + rng() * 0.4;
    if (score >= worst) continue;
    const front = Array.from({ length: n + 1 }, (_, i) => at(i / n, 0)), back = Array.from({ length: n + 1 }, (_, i) => at(1 - i / n, deep(1 - i / n))), rim = green ? [...front, ...back.slice(1, -1)] : [...front, ...back], crossed = across.some((p) => far(p, c) < 60 && toRim(rim, p) < 1.5) ? 9 : 0;
    if (score + crossed >= worst) continue; worst = score + crossed;
    const last = open > 0 ? back[0]! : back[n]!, wide = seenFrom({ ...c, yaw: facing + Math.PI }, last)[0] > 0 ? 1 : -1, tip = open > 0 ? front[n]! : front[0]!;
    best = { rim, sides: green ? [[front[n]!, ...back.slice(1, -1), front[0]!]] : [back, [tip, mix(tip, last, 0.5), last]], corners: green ? back.slice(2, -2) : [last, mix(last, open > 0 ? back[1]! : back[n - 1]!, 0.5)], x: c.x, z: c.z, yaw: facing + Math.PI, hx: w / 2, hz: d / 2, wide, wedge: !green, green: o.stage <= 4 };
  }
  return worst > 40 ? null : best;
}
