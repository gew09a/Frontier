import type { CollisionWorld } from '../world.ts';
import { inConvex, poolLevel } from './index.ts';
import type { DungeonDef, LiftDef, VentDef } from './types.ts';

/**
 * Floors that go up and down, and places where the wind comes up out of the floor. Where a lift is follows from four numbers both
 * sides hear of (WireDungeon.lifts), as with water; both let their movement step ask the same height for it, so whoever stands on
 * one rides without a jerk. A vent never changes: it is part of the building.
 */
export interface WireLift { /** Heights, and server times. */ from: number; to: number; start: number; end: number }
export type LiftStates = Readonly<Record<string, WireLift>> | undefined;

export const liftHeight = (w: WireLift, now: number): number => poolLevel(w, now);
export const liftUnder = (def: Pick<DungeonDef, 'lifts'>, x: number, z: number): LiftDef | null => def.lifts?.find((l) => inConvex(l.shape, x, z)) ?? null;
/** The middle of it: where one stands best. */
export const liftMiddle = (l: LiftDef): { x: number; z: number } => ({ x: l.shape.reduce((s, p) => s + p[0], 0) / l.shape.length, z: l.shape.reduce((s, p) => s + p[1], 0) / l.shape.length });
/** Gates that belong to a lift: open only where it stands. */
export const liftGates = (l: LiftDef): string[] => [...new Set(Object.values(l.gates ?? {}).flat())];

/** A step late it may still be a hair short of where it stops. */
const SETTLES_MS = 200;

/** Lets a world know of its lifts and vents. */
export function fitLifts(world: CollisionWorld, def: Pick<DungeonDef, 'lifts' | 'vents'>, states: () => LiftStates, now: () => number): void {
  const lifts = def.lifts ?? [], vents = def.vents ?? [];
  if (lifts.length > 0) {
    const still = world.height;
    world.height = (x, z) => { const l = liftUnder(def, x, z), w = l && states()?.[l.id]; return w ? liftHeight(w, now()) : still(x, z); };
    world.rides = (x, z) => { const l = liftUnder(def, x, z), w = l && states()?.[l.id]; return !!w && w.from !== w.to && now() > w.start && now() < w.end + SETTLES_MS; };
  }
  if (vents.length > 0) world.vents = (x, z) => ventAt(vents, x, z);
}

/** The vent one stands in, or hangs over. */
export const ventAt = (vents: readonly VentDef[], x: number, z: number): VentDef | null => { for (const v of vents) if ((x - v.x) ** 2 + (z - v.z) ** 2 < v.r * v.r) return v; return null; };
