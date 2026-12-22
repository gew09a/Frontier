import { waterAt } from '../../continent/index.ts';
import { hashString, mulberry32 } from '../../rng.ts';
import type { Stage } from '../stages.ts';
import { corner, overlaps, readGround, type Ground, type Pt, type Rect } from './ground.ts';
import { greensOf, type Greens } from './greens.ts';
import { Lots, type Lot } from './lots.ts';
import { ringAround, type Ring } from './rings.ts';
import { findShore, patches, type Patch, type Shore } from './shore.ts';
import { openWays, pickCentre, squareAt, within, type Square } from './square.ts';
import { Net, lengthOf, pointOn, type Street } from './streets.ts';

/**
 * The plan of a place: everything it could ever become, worked out once from its name and the ground, with the
 * stage at which each part appears. A settlement at some stage is a part of its plan, so it always grows and
 * never moves: a lot that is a field today is a cottage next month and two town houses a year later.
 */
export interface TownPlan {
  id: string;
  centre: Pt;
  square: Square;
  greens: Greens;
  streets: Street[];
  lots: Lot[];
  /** The town's wall, and the city's. */
  rings: Ring[];
  shore: Shore | null;
  patches: Patch[];
  /** How far from the middle anything stands, by stage. */
  radius: number[];
  /** How much of a street is there, by stage: metres from its beginning. */
  shown: ReadonlyMap<Street, readonly number[]>;
}

/** House lots in all, and how far from the square they may lie at first, by stage. */
const LOTS = [0, 0, 0, 7, 22, 54, 112, 190], FAR = [0, 0, 0, 40, 58, 82, 118, 158];
/** Lanes that are opened before anybody needs them. */
const EARLY = [0, 0, 0, 0, 3, 5, 7, 8];
/** What is kept for the steward: size, when it may be used, and how far out. */
const KEPT: readonly (readonly [phase: number, kind: 's' | 'm' | 'l', from: number, near: number, far: number])[] = [
  [3, 'l', 5, 0, 60], [3, 'm', 3, 0, 60], [3, 'm', 3, 0, 80], [3, 's', 3, 18, 90], [4, 'm', 4, 0, 110], [4, 'm', 4, 20, 130], [4, 's', 4, 40, 140],
  [5, 'l', 6, 0, 150], [5, 'm', 5, 25, 150], [5, 'm', 5, 40, 170], [5, 's', 5, 60, 170], [6, 'm', 6, 40, 210], [6, 'm', 6, 60, 230], [6, 'l', 7, 20, 230], [7, 'm', 7, 60, 260],
];

const plans = new Map<string, TownPlan>();
const MOST_PLANS = 96;
/** Worked out once and kept: a tenth of a second is nothing for a town, but it is for a tick. */
export function planOf(s: { id: string; x: number; z: number; yaw: number; origin?: 'site' | 'charter' }): TownPlan {
  const key = `${s.id}|${s.x.toFixed(1)}|${s.z.toFixed(1)}`;
  let p = plans.get(key);
  if (!p) {
    if (plans.size >= MOST_PLANS) plans.delete(plans.keys().next().value!);
    plans.set(key, p = drawPlan(s));
  }
  return p;
}
export const forgetPlans = (): void => plans.clear();

export function drawPlan(s: { id: string; x: number; z: number; yaw: number; origin?: 'site' | 'charter' }): TownPlan {
  // Whoever plants a charter means this spot; the land only means about here.
  const centre = pickCentre(s.x, s.z, s.origin === 'charter' ? 8 : 16), rng = mulberry32(hashString(`${s.id}:plan`));
  const g = readGround(centre.x, centre.z, s.id), net = new Net(g, mulberry32(hashString(`${s.id}:paths`))), square = squareAt(centre, s.yaw + Math.PI / 2, rng);
  for (let i = 0; i < net.block.length; i++) if (within(square.rim, g.x(i), g.z(i))) net.block[i] = 1;
  openWays(net, square);
  const greens = greensOf(net, square), lots = new Lots(net, square, rng);
  for (const st of net.streets) lots.front(st);
  let houses = 0, shore: Shore | null = null;
  const rings: Ring[] = [];
  for (let phase = 3; phase <= 7; phase++) {
    for (const [at, kind, from, near, far] of KEPT) if (at === phase) lots.reserve(kind, from, { near, far }) ?? lots.reserve(kind, from, { far: far + 90 });
    if (phase === 4) {
      const had = net.streets.length;
      shore = findShore(net, centre);
      if (net.streets.length > had) lots.front(net.streets[net.streets.length - 1]!);
      if (shore) { const mid = shore.line[shore.line.length >> 1]!, quay = lots.reserve('m', 5, { far: 400, at: { x: mid.x - shore.ox * 9, z: mid.z - shore.oz * 9 } }); if (quay && Math.hypot(quay.x - mid.x, quay.z - mid.z) < 60) { quay.kind = 'shore'; quay.name = 'shore1'; } }
    }
    let far = FAR[phase]!;
    for (let k = 0; k < EARLY[phase]!; k++) openLane(net, lots, phase, far, rng);
    for (let tries = 0; houses < LOTS[phase]! && tries < 1500; tries++) {
      if (lots.nextAt <= far) { if (lots.takeNext(phase)) houses++; continue; }
      if (openLane(net, lots, phase, far, rng)) continue;
      // Used up: a little further out, and in the end there are fewer houses than there might be.
      far += 10;
      if (far > 250) break;
    }
    if (phase === 5 || phase === 6) { const r = ringAround(net, lots.list, phase, rings[0] ?? null); if (r) rings.push(r); }
  }
  for (const st of net.streets) if (st.kind !== 'road') st.bridges = overWater(st);
  const busy = (r: Rect): number => {
    let until = 9;
    for (const l of lots.list) if (l.from < until && overlaps(l, r, 1.5)) until = l.from;
    for (const u of [-1, -0.5, 0, 0.5, 1]) for (const v of [-1, 0, 1]) { const p = corner(r, u, v); if (net.edge(p.x, p.z) < 1.2) until = Math.min(until, 3); if (net.block[g.index(p.x, p.z)] === 2) until = Math.min(until, 5); }
    return until;
  };
  const wild = mulberry32(hashString(`${s.id}:fields`)), noise: number[] = [];
  const fields = patches(g, centre, (k) => { while (noise.length <= k) noise.push(wild()); return noise[k]!; }, busy);
  const shown = lengths(net.streets, lots.list);
  const radius = [0, 0, 0, 0, 0, 0, 0, 0].map((_, st) => Math.max(st > 0 ? 16 : 0, ...lots.list.filter((l) => l.from <= st).map((l) => Math.hypot(l.x - centre.x, l.z - centre.z) + Math.hypot(l.hx, l.hz))));
  return { id: s.id, centre, square, greens, streets: net.streets, lots: lots.list, rings, shore, patches: fields, radius, shown };
}

/** A way to the biggest hole between the streets, and where it can be had, one that goes through instead of ending there. */
function openLane(net: Net, lots: Lots, phase: number, far: number, rng: () => number): boolean {
  const { g, near, block } = net;
  let best = -1, bestScore = -Infinity;
  for (let i = 0; i < near.length; i++) {
    if (near[i]! < 19 || block[i] || g.taken[i] || g.wet[i] || g.grade[i]! > 0.36) continue;
    const x = g.x(i), z = g.z(i), d = Math.hypot(x - g.cx, z - g.cz);
    if (d > far + 6 || d > 226) continue;
    const score = Math.min(34, near[i]!) - d * 0.3 - g.grade[i]! * 20 + ((i * 7919) % 97) * 0.05;
    if (score > bestScore) { bestScore = score; best = i; }
  }
  if (best < 0) return false;
  const p = { x: g.x(best), z: g.z(best) }, way = net.wayTo(p, { most: 420 });
  // Nobody gets there, or it is hardly worth a street: no reason to look at it again.
  if (!way || way.points.length < 2 || lengthOf(way.points) < 15) { for (const d of [0, 1, -1, g.n, -g.n, g.n + 1, g.n - 1, -g.n + 1, -g.n - 1]) near[best + d] = Math.min(18, near[best + d]!); return true; }
  const first: Street = { kind: way.cost > 80 && phase < 7 ? 'street' : 'lane', half: phase < 6 ? 2.1 : 1.8, points: way.points, start: way.start, from: phase, bridges: [] };
  const second = net.wayTo(p, { shun: net.around(way.points, 26), most: way.cost * 3 + 160 });
  net.add(first); lots.front(first);
  if (second && second.points.length > 1 && Math.hypot(second.points[0]!.x - way.points[0]!.x, second.points[0]!.z - way.points[0]!.z) > 22 && rng() < 0.85) {
    const lane: Street = { kind: 'lane', half: 1.7, points: second.points, start: second.start, from: phase, bridges: [], twin: first };
    first.twin = lane;
    net.add(lane); lots.front(lane);
  }
  return true;
}

/** Stretches of a street that need a bridge. */
function overWater(s: Street): [number, number][] {
  const len = lengthOf(s.points), out: [number, number][] = [];
  let from = -1;
  for (let d = 0; d <= len; d += 1) {
    const p = pointOn(s.points, d), w = waterAt(p.x, p.z), wet = w !== null && w.depth > 0.12;
    if (wet && from < 0) from = d;
    if (!wet && from >= 0) { out.push([Math.max(0, from - 1.6), Math.min(len, d + 1.6)]); from = -1; }
  }
  return out;
}

/** A street is there as far as somebody lives on it, or another one leaves it. */
function lengths(streets: readonly Street[], lots: readonly Lot[]): Map<Street, number[]> {
  const out = new Map<Street, number[]>(streets.map((s) => [s, [0, 0, 0, 0, 0, 0, 0, 0]])), whole = new Map(streets.map((s) => [s, lengthOf(s.points)]));
  for (const l of lots) { const r = out.get(l.street)!, len = whole.get(l.street)!; for (let st = l.from; st <= 7; st++) r[st] = Math.max(r[st]!, Math.min(len, l.at + l.hx + 1)); }
  // Two that run towards each other meet as soon as both are most of the way.
  for (const s of streets) if (s.twin) { const a = out.get(s)!, b = out.get(s.twin)!, la = whole.get(s)!, lb = whole.get(s.twin)!; for (let st = 0; st <= 7; st++) if (a[st]! > la * 0.45 && b[st]! > lb * 0.45) { a[st] = la; b[st] = lb; } }
  // Backwards: whoever leaves a street came after it.
  for (let i = streets.length - 1; i >= 0; i--) {
    const s = streets[i]!, mine = out.get(s)!;
    if (mine[7] === 0) continue;
    for (let k = 0; k < i; k++) {
      const at = alongLine(streets[k]!.points, s.points[0]!), theirs = out.get(streets[k]!)!;
      if (at !== null) for (let st = 0; st <= 7; st++) if (mine[st]! > 0) theirs[st] = Math.max(theirs[st]!, at + 1);
    }
  }
  return out;
}
function toPiece(a: Pt, b: Pt, p: Pt): { d: number; t: number } {
  const dx = b.x - a.x, dz = b.z - a.z, t = Math.max(0, Math.min(1, ((p.x - a.x) * dx + (p.z - a.z) * dz) / (dx * dx + dz * dz || 1)));
  return { d: Math.hypot(p.x - a.x - dx * t, p.z - a.z - dz * t), t };
}
/** Where on a line a point lies that is supposed to be on it. */
function alongLine(pts: readonly Pt[], p: Pt): number | null {
  let at = 0, best = 2.5, out: number | null = null;
  for (let i = 1; i < pts.length; i++) {
    const a = pts[i - 1]!, b = pts[i]!, len = Math.hypot(b.x - a.x, b.z - a.z), { d, t } = toPiece(a, b, p);
    if (d < best) { best = d; out = at + len * t; }
    at += len;
  }
  return out;
}
export type { Ground, Lot, Ring, Shore, Patch, Street, Square, Pt };
export const stageOf = (n: number): Stage => Math.max(0, Math.min(7, n)) as Stage;
