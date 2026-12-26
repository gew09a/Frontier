import { createUnderland, digCave, type CaveDef, type CaveSpot, type CaveZone, type Underland } from './index.ts';
import { UNDERFOLD } from './underfold.ts';

/** Every cave there is. A new one is a line here (docs/CAVES.md). */
export const CAVES: readonly CaveDef[] = [UNDERFOLD];

const dug = new Map<CaveZone, Underland | null>();
/** What lies under a land, worked out when somebody first asks. Null: nothing. */
export function underlandOf(zone: CaveZone, land: (x: number, z: number) => number): Underland | null {
  let u = dug.get(zone);
  if (u === undefined) { const mine = CAVES.filter((c) => c.zone === zone); dug.set(zone, u = mine.length ? createUnderland(mine.map((c) => digCave(c, land)), land) : null); }
  return u;
}
/** The land has been put in place of the made-up one: dig again. */
export function forgetUnderland(): void { dug.clear(); }

/** Everybody and everything that is down there, true places. For whoever counts what a country has. */
export const livesBelow = CAVES.flatMap((c) => (c.life?.spawns ?? []).map((s) => ({ ...s, area: c.area ?? null }))), liesBelow = CAVES.flatMap((c) => c.life?.things ?? []);

const doors = new Map(CAVES.flatMap((c) => (c.life?.people ?? []).map((p) => [p.id, { ...p, yaw: p.yaw ?? 0, sheet: c.sheet }] as const)));
/** Where somebody stands who lives in a cave: his true place, and on which sheet. */
export const doorBelow = (id: string): (CaveSpot & { yaw: number; sheet: number }) | undefined => doors.get(id);
