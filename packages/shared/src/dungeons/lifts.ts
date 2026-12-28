import { TIER_SHEET, onSheet, sheetOf, trueX } from '../caves/under.ts';
import type { CollisionWorld, Floors } from '../world.ts';
import { clockAt, isPhase, type WireClock } from './clocks.ts';
import { tierNames } from './ground.ts';
import { inConvex, poolLevel } from './index.ts';
import type { DungeonDef, LiftDef } from './types.ts';

/**
 * Floors that go up and down, wind that blows out of the floor, and wind that blows across. Where a lift is follows from the time and
 * from four numbers both sides hear of (WireDungeon.lifts), or from a clock alone; both let their movement step ask the same height
 * for it, so whoever stands on one rides without a jerk. A lift is a tier of its own: one steps onto it where it lies level with
 * something, and what it comes up under it takes along.
 */
export interface WireLift { /** Heights, and server times. */ from: number; to: number; start: number; end: number }
export interface LiftState { lifts?: Readonly<Record<string, WireLift>>; clocks?: Readonly<Record<string, WireClock>>; /** Winds that have died down for good. */ quiet?: readonly string[] }

/** The levels it is between, by its clock: where the phase before has left it, and where this one takes it. */
function byClock(def: Pick<DungeonDef, 'clocks'>, l: LiftDef, s: LiftState, now: number): WireLift | null {
  const c = def.clocks?.find((q) => q.id === l.by!.clock), w = s.clocks?.[l.by!.clock]; if (!c || !w) return null;
  const at = clockAt(c, w, now), of = (i: number): number => { for (let k = 0; k < c.phases.length; k++) { const to = l.by!.at[c.phases[(i - k + c.phases.length * 2) % c.phases.length]!.id]; if (to !== undefined) return l.levels[to]!; } return l.levels[l.start]!; };
  return { from: of(at.i - 1), to: of(at.i), start: now - at.since, end: now - at.since + l.seconds * 1000 };
}
const stateOf = (def: Pick<DungeonDef, 'clocks'>, l: LiftDef, s: LiftState, now: number): WireLift | null => (l.by ? byClock(def, l, s, now) : s.lifts?.[l.id] ?? null);
export function liftHeight(def: Pick<DungeonDef, 'clocks'>, l: LiftDef, s: LiftState, now: number): number { const w = stateOf(def, l, s, now); return w ? poolLevel(w, now) : l.levels[l.start]!; }
/** A step late it may still be a hair short of where it stops. */
const SETTLES_MS = 200;
export function liftMoves(def: Pick<DungeonDef, 'clocks'>, l: LiftDef, s: LiftState, now: number): boolean { const w = stateOf(def, l, s, now); return w !== null && w.from !== w.to && now > w.start && now < w.end + SETTLES_MS; }
/** Does it carry anybody at the moment? Not at a loose level, once it has got there. */
export function liftHolds(def: Pick<DungeonDef, 'clocks'>, l: LiftDef, s: LiftState, now: number): boolean {
  if (!l.loose?.length) return true;
  const w = stateOf(def, l, s, now), at = w ? w.to : l.levels[l.start]!; return !(l.loose.some((k) => l.levels[k] === at) && (!w || now >= w.end));
}
/** And how much higher or lower it is here than its level says. */
function lean(l: LiftDef, x: number, z: number): number {
  if (!l.rise || l.shape.length < 4) return 0;
  const [a, b, c, d] = l.shape as unknown as readonly [readonly [number, number], readonly [number, number], readonly [number, number], readonly [number, number]], mx = (a[0] + b[0]) / 2, mz = (a[1] + b[1]) / 2, dx = (c[0] + d[0]) / 2 - mx, dz = (c[1] + d[1]) / 2 - mz;
  return l.rise * Math.max(0, Math.min(1, ((x - mx) * dx + (z - mz) * dz) / (dx * dx + dz * dz)));
}
/** The middle of it: where one stands best. True x. */
export const liftMiddle = (l: LiftDef): { x: number; z: number } => ({ x: l.shape.reduce((s, p) => s + p[0], 0) / l.shape.length, z: l.shape.reduce((s, p) => s + p[1], 0) / l.shape.length });
/** Its place in the game: behind the last of the tiers. */
export const liftSheet = (def: Pick<DungeonDef, 'floors' | 'lands'>, i: number): number => TIER_SHEET + tierNames(def).length + i;

/** As in ground.ts: whatever lies no further above one's feet carries. */
const REACH_M = 0.6, /** And so far below the fixed floor it still goes before it. */ LEVEL = 0.3;

/** Lets a world of one's own know of its lifts and winds. The floors it had before stay as they are for whoever keeps them. */
export function fitLifts(world: { -readonly [K in keyof CollisionWorld]: CollisionWorld[K] }, def: DungeonDef, state: () => LiftState, now: () => number): void {
  const { lifts = [], vents = [], winds = [] } = def;
  if (vents.length > 0) world.vents = (x, y, z) => { const tx = trueX(x); for (const v of vents) if ((tx - v.x) ** 2 + (z - v.z) ** 2 < v.r * v.r && y >= v.from && y < v.to && (!v.during || isPhase(def, state().clocks ?? {}, v.during, now()))) return v.mps; return null; };
  if (winds.length > 0) world.winds = (x, z) => { const tx = trueX(x); for (const w of winds) if (w.shapes.some((s) => inConvex(s, tx, z)) && (!w.during || isPhase(def, state().clocks ?? {}, w.during, now())) && !(w.until && state().quiet?.includes(w.id))) return w.blows; return null; };
  if (lifts.length === 0) return;
  const { floors: fixed, height } = world; if (!fixed) throw new Error(`${def.id}: lifts need a wide place`);
  const first = liftSheet(def, 0), n = fixed.sheets.length, yAt = (l: LiftDef, x: number, z: number): number => (inConvex(l.shape, x, z) && liftHolds(def, l, state(), now()) ? liftHeight(def, l, state(), now()) + lean(l, x, z) : -Infinity), of = (wx: number): number => { const i = sheetOf(wx) - first; return i >= 0 && i < lifts.length ? i : -1; };
  /** Which of the fixed floors is under his feet, from wherever he comes. */
  const below = (wx: number, z: number, y: number): number => { const x = of(wx) < 0 ? wx : trueX(wx); return x + fixed.shift(x, z, y); };
  world.height = (wx, z) => { const i = of(wx); if (i < 0) return height(wx, z); const l = lifts[i]!, y = yAt(l, trueX(wx), z); return y > -Infinity ? y : height(below(wx, z, liftHeight(def, l, state(), now())), z); };
  const floors: Floors = {
    sheets: [...fixed.sheets, ...lifts.map((_, i) => first + i)],
    bounds: [...fixed.bounds, ...lifts.map((l) => ({ minX: Math.min(...l.shape.map((p) => p[0])), maxX: Math.max(...l.shape.map((p) => p[0])), minZ: Math.min(...l.shape.map((p) => p[1])), maxZ: Math.max(...l.shape.map((p) => p[1])) }))],
    near(x, z) { let bits = fixed.near(x, z); lifts.forEach((l, i) => { if (inConvex(l.shape, x, z)) bits |= 1 << (n + i); }); return bits; },
    height: (k, x, z) => (k < n ? fixed.height(k, x, z) : yAt(lifts[k - n]!, x, z)),
    shift(wx, z, y) {
      const x = trueX(wx); let best = -1, h = -Infinity;
      lifts.forEach((l, i) => { const q = yAt(l, x, z); if (q <= y + REACH_M && q > h) { h = q; best = i; } });
      const at = below(wx, z, y), q = height(at, z);
      return (best >= 0 && (q > y + REACH_M || h >= q - LEVEL) ? onSheet(x, first + best) : at) - wx;
    },
  };
  world.floors = floors;
  world.rides = (wx) => { const i = of(wx); return i >= 0 && liftHolds(def, lifts[i]!, state(), now()) && liftMoves(def, lifts[i]!, state(), now()); };
}
