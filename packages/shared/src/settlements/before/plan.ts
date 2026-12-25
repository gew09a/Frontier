import { waterAt } from '../../continent/index.ts';
import { hashString, mulberry32 } from '../../rng.ts';
import type { Stage } from '../stages.ts';
import type { Keep } from '../types.ts';
import { Buckets, STEP, overlaps, readGround, type Ground, type Pt, type Rect } from './ground.ts';
import { greensOf, type Greens } from './greens.ts';
import { Lots, type Lot } from './lots.ts';
import { ringAround, type Ring } from './rings.ts';
import { findShore, patches, type Patch, type Shore } from './shore.ts';
import { openWays, pickCentre, squareAt, within, type Square } from './square.ts';
import { Net, evenly, lengthOf, pointOn, type Street } from './streets.ts';

/**
 * How a founded place was laid out before it grew by the rules of the towns (town/). Nothing is built after it any more. It is asked one
 * last time when a settlement comes out of an old save: where did that inn stand? (See `moveIn` in stewardship.ts.)
 *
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
const LOTS = [0, 0, 0, 8, 24, 66, 142, 245], FAR = [0, 0, 0, 34, 46, 66, 94, 126];
/** Lanes that are opened before anybody needs them. */
const EARLY = [0, 0, 0, 0, 2, 2, 3, 3];
/** What is kept for the steward: size, when it may be used, and how far out. */
const KEPT: readonly (readonly [phase: number, kind: 's' | 'm' | 'l', from: number, near: number, far: number])[] = [
  [3, 'l', 5, 0, 60], [3, 'm', 3, 0, 60], [3, 'm', 3, 0, 80], [3, 's', 3, 18, 90], [4, 'm', 4, 0, 110], [4, 'm', 4, 20, 130], [4, 's', 4, 40, 140],
  [5, 'l', 6, 0, 150], [5, 'm', 5, 25, 150], [5, 'm', 5, 40, 170], [5, 's', 5, 60, 170], [6, 'm', 6, 40, 210], [6, 'm', 6, 60, 230], [6, 'l', 7, 20, 230], [7, 'm', 7, 60, 260],
];

const plans = new Map<string, TownPlan>();
const MOST_PLANS = 96;
/** Worked out once and kept: a tenth of a second is nothing for a town, but it is for a tick. */
export function planOf(s: PlanSeat): TownPlan {
  const key = keyOf(s);
  return plans.get(key) ?? workOn(key, s, () => true)!;
}
/** The same in pieces of a millisecond or two, as long as `more` says so: null until it is ready. For whoever has a tick or a frame to keep. */
export function planWithin(s: PlanSeat, more: () => boolean): TownPlan | null {
  const key = keyOf(s);
  return plans.get(key) ?? workOn(key, s, more);
}
/** Worked out already? */
export const isPlanned = (s: PlanSeat): boolean => plans.has(keyOf(s));
export type PlanSeat = { id: string; x: number; z: number; yaw: number; origin?: 'site' | 'charter'; keeps?: readonly Keep[] };
const marks = new WeakMap<readonly Keep[], string>();
/** The same things in the way, the same mark. Worked out once per list, because plans are asked for all the time. */
export function keepsMark(keeps: readonly Keep[] | undefined): string {
  if (!keeps?.length) return '';
  let m = marks.get(keeps);
  if (m === undefined) marks.set(keeps, m = `|${hashString(keeps.map((k) => `${k.x},${k.z},${k.r}`).join(';')).toString(36)}`);
  return m;
}
const keyOf = (s: PlanSeat): string => `${s.id}|${s.x.toFixed(1)}|${s.z.toFixed(1)}${keepsMark(s.keeps)}`;
const drawing = new Map<string, Generator<undefined, TownPlan>>();
function workOn(key: string, s: PlanSeat, more: () => boolean): TownPlan | null {
  let job = drawing.get(key);
  if (!job) drawing.set(key, job = planSteps(s));
  for (;;) {
    const q = job.next();
    if (q.done) {
      drawing.delete(key);
      if (plans.size >= MOST_PLANS) plans.delete(plans.keys().next().value!);
      plans.set(key, q.value);
      return q.value;
    }
    if (!more()) return null;
  }
}
export const forgetPlans = (): void => { plans.clear(); drawing.clear(); };

export function drawPlan(s: PlanSeat): TownPlan {
  for (const job = planSteps(s);;) { const q = job.next(); if (q.done) return q.value; }
}
/** Stops for breath every millisecond or two. */
function* planSteps(s: PlanSeat): Generator<undefined, TownPlan> {
  // Whoever plants a charter means this spot; the land only means about here.
  const centre = pickCentre(s.x, s.z, s.origin === 'charter' ? 8 : 16), rng = mulberry32(hashString(`${s.id}:plan`));
  const g = readGround(centre.x, centre.z, s.id, s.keeps), net = new Net(g, mulberry32(hashString(`${s.id}:paths`))), square = squareAt(centre, s.yaw + Math.PI / 2, rng);
  yield;
  for (let i = 0; i < net.block.length; i++) if (within(square.rim, g.x(i), g.z(i))) net.block[i] = 1;
  openWays(net, square);
  yield;
  const greens = greensOf(net, square), lots = new Lots(net, square, rng);
  for (const st of net.streets) lots.front(st);
  let houses = 0, shore: Shore | null = null;
  const rings: Ring[] = [];
  for (let phase = 3; phase <= 7; phase++) {
    for (const [at, kind, from, near, far] of KEPT) if (at === phase) { if (!lots.reserve(kind, from, { near, far })) lots.reserve(kind, from, { far: far + 90 }); yield; }
    if (phase === 4) {
      const had = net.streets.length;
      shore = findShore(net, centre);
      if (net.streets.length > had) lots.front(net.streets[net.streets.length - 1]!);
      if (shore) { const mid = shore.line[shore.line.length >> 1]!, quay = lots.reserve('m', 5, { far: 400, at: { x: mid.x - shore.ox * 9, z: mid.z - shore.oz * 9 } }); if (quay && Math.hypot(quay.x - mid.x, quay.z - mid.z) < 60) { quay.kind = 'shore'; quay.name = 'shore1'; } }
    }
    let far = FAR[phase]!;
    for (let k = 0; k < EARLY[phase]!; k++) { openLane(net, lots, phase, far, rng); yield; }
    let filled = 0;
    for (let tries = 0; houses < LOTS[phase]! && tries < 1500; tries++) {
      if (lots.nextAt <= far) { if (lots.takeNext(phase)) houses++; if (tries % 8 === 0) yield; continue; }
      yield;
      // First every gap between the houses that are there, then a new lane, then further out.
      if (phase >= 4 && far > filled + 8) { filled = far; if (lots.infill(far) > 0) continue; }
      if (openLane(net, lots, phase, far, rng)) continue;
      // Used up: a little further out, and in the end there are fewer houses than there might be.
      far += 10;
      if (far > 250) break;
    }
    if (phase === 5 || phase === 6) { const r = ringAround(net, lots.list, phase, rings[0] ?? null); if (r) rings.push(r); yield; }
  }
  // Nobody moves in where the wall runs past the front door.
  const walls = rings.map((r) => ({ from: r.from, points: [...r.runs.flatMap((w) => evenly(w, 2).map((q) => ({ ...q, r: 3.2 }))), ...r.towers.map((t) => ({ x: t.x, z: t.z, r: 4.6 }))] }));
  const shutIn = (l: Lot): boolean => { const f = inFront(l); return walls.some((w) => w.from <= l.from && w.points.some((q) => Math.hypot(q.x - f.x, q.z - f.z) < q.r)); };
  const list = lots.list.filter((l) => (l.kind !== 'house' && l.kind !== 'wide' && l.kind !== 'long') || !shutIn(l));
  const all = lengths(net.streets, list);
  // A lane on which nobody ever came to live was never more than an idea.
  const streets = net.streets.filter((st) => all.get(st)![7]! > 0), shown = new Map(streets.map((st) => [st, all.get(st)!]));
  for (const st of streets) if (st.kind !== 'road') st.bridges = overWater(st);
  yield;
  // Who comes to need a piece of ground, and when.
  const later = new Buckets<Pt & { half: number; from: number }>(24);
  for (const st of streets) for (const p of evenly(st.points, 3)) later.add({ ...p, half: st.half, from: Math.max(st.from, shown.get(st)!.findIndex((m) => m > 0)) }, p.x, p.z, 12);
  const busy = (r: Rect): number => {
    let until = 9;
    for (const l of list) if (l.from < until && overlaps(l, r, 1.5)) until = l.from;
    for (const p of later.near(r.x, r.z)) if (p.from < until) { const c = Math.cos(r.yaw), sn = Math.sin(r.yaw), dx = p.x - r.x, dz = p.z - r.z; if (Math.abs(dx * c - dz * sn) < r.hx + p.half + 0.8 && Math.abs(dx * sn + dz * c) < r.hz + p.half + 0.8) until = p.from; }
    for (const ring of rings) if (ring.from < until && ring.line.some((p) => Math.hypot(p.x - r.x, p.z - r.z) < Math.hypot(r.hx, r.hz) + 3)) until = ring.from;
    return until;
  };
  const wild = mulberry32(hashString(`${s.id}:fields`)), noise: number[] = [];
  const fields = patches(g, centre, (k) => { while (noise.length <= k) noise.push(wild()); return noise[k]!; }, busy);
  const radius = [0, 0, 0, 0, 0, 0, 0, 0].map((_, st) => Math.max(st > 0 ? 16 : 0, ...list.filter((l) => l.from <= st).map((l) => Math.hypot(l.x - centre.x, l.z - centre.z) + Math.hypot(l.hx, l.hz))));
  return { id: s.id, centre, square, greens, streets, lots: list, rings, shore, patches: fields, radius, shown };
}

/** A step outside the door. */
const inFront = (l: Rect): Pt => ({ x: l.x + Math.sin(l.yaw) * (l.hz + 1), z: l.z + Math.cos(l.yaw) * (l.hz + 1) });

function cutsLot(lots: Lots, points: readonly Pt[], half: number): boolean {
  const line = evenly(points, 1.5);
  return lots.list.some((l) => line.some((p) => { const sn = Math.sin(l.yaw), c = Math.cos(l.yaw), dx = p.x - l.x, dz = p.z - l.z; return Math.abs(dx * c - dz * sn) < l.hx + half - 0.6 && Math.abs(dx * sn + dz * c) < l.hz + half - 0.6; }));
}

/** Is there room for a house or two around this spot? */
function roomy(net: Net, i: number): boolean {
  const { g, block, near } = net;
  let free = 0;
  for (let dr = -3; dr <= 3; dr++) for (let dc = -3; dc <= 3; dc++) { const k = i + dr * g.n + dc; if (k >= 0 && k < block.length && !block[k] && !g.taken[k] && !g.wet[k] && g.grade[k]! < 0.4 && near[k]! > 8) free++; }
  return free >= 30;
}
/** A way to the biggest hole between the streets, and where it can be had, one that goes through instead of ending there. */
function openLane(net: Net, lots: Lots, phase: number, far: number, rng: () => number): boolean {
  const { g, near, block } = net, w = Math.min(g.n >> 1, Math.ceil((Math.min(far + 6, 226)) / STEP)), mid = g.n >> 1;
  let best = -1, bestScore = -Infinity;
  for (let r = mid - w; r < mid + w; r++) for (let c = mid - w; c < mid + w; c++) {
    const i = r * g.n + c;
    if (near[i]! < 19 || block[i] || g.taken[i] || g.wet[i] || g.grade[i]! > 0.36) continue;
    const d = Math.hypot(g.x(i) - g.cx, g.z(i) - g.cz);
    if (d > far + 6 || d > 226) continue;
    const score = Math.min(34, near[i]!) - d * 0.3 - g.grade[i]! * 20 + ((i * 7919) % 97) * 0.05;
    if (score > bestScore) { if (roomy(net, i)) { bestScore = score; best = i; } else near[i] = 18.5; }
  }
  if (best < 0) return false;
  const p = { x: g.x(best), z: g.z(best) }, way = net.wayTo(p, { most: 420 });
  // Nobody gets there, or it is hardly worth a street, or it would cut through somebody's yard: no reason to look at it again.
  if (!way || way.points.length < 2 || lengthOf(way.points) < 15 || cutsLot(lots, way.points, 1.6)) { for (const d of [0, 1, -1, g.n, -g.n, g.n + 1, g.n - 1, -g.n + 1, -g.n - 1]) near[best + d] = Math.min(18, near[best + d]!); return true; }
  const first: Street = { kind: way.cost > 80 && phase < 7 ? 'street' : 'lane', half: way.cost > 80 && phase < 7 ? 1.9 : 1.6, points: way.points, start: way.start, from: phase, bridges: [] };
  const second = net.wayTo(p, { shun: net.around(way.points, 26), most: way.cost * 3 + 160 });
  net.add(first); lots.front(first);
  // Rounded off, it may cut the corner of a yard. Then the lane simply ends where it ends.
  if (second && second.points.length > 1 && !cutsLot(lots, second.points, 1.5) && Math.hypot(second.points[0]!.x - way.points[0]!.x, second.points[0]!.z - way.points[0]!.z) > 22 && rng() < 0.85) {
    const lane: Street = { kind: 'lane', half: 1.5, points: second.points, start: second.start, from: phase, bridges: [], twin: first };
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
