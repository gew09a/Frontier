import { createUnderland, digCave, digLater, onSheet, type CaveDef, type CaveSpot, type CaveZone, type Underland } from './index.ts';
import { UNDERFOLD } from './underfold.ts';
import { FRONT_CAVES } from '../frontline/wild/caves.ts';
import { AT_HOME } from '../which.ts';
export { HEART, POOL } from './underfold.ts';

/** Every cave there is. A new one is a line here (docs/CAVES.md). */
export const CAVES: readonly CaveDef[] = AT_HOME ? [UNDERFOLD] : FRONT_CAVES;

const dug = new Map<CaveZone, Underland | null>();
/** What lies under a land, worked out when somebody first asks. Null: nothing. */
export function underlandOf(zone: CaveZone, land: (x: number, z: number) => number): Underland | null {
  let u = dug.get(zone);
  if (u === undefined) { const mine = CAVES.filter((c) => c.zone === zone); dug.set(zone, u = mine.length ? createUnderland(mine.map((c) => (AT_HOME ? digCave(c, land) : digLater(c, land))), land) : null); }
  return u;
}
/** The land has been put in place of the made-up one: dig again. */
export function forgetUnderland(): void { dug.clear(); }

/** Everybody and everything that is down there, with x on the sheet of the cave as the server has it. */
export const livesBelow = CAVES.flatMap((c) => (c.life?.spawns ?? []).map((s) => ({ ...s, x: onSheet(s.x, c.sheet), area: c.area ?? null }))), liesBelow = CAVES.flatMap((c) => (c.life?.things ?? []).map((t) => ({ ...t, x: onSheet(t.x, c.sheet) })));

const doors = new Map(CAVES.flatMap((c) => (c.life?.people ?? []).map((p) => [p.id, { ...p, x: onSheet(p.x, c.sheet), yaw: p.yaw ?? 0 }] as const)));
/** Where somebody stands who lives in a cave, x on its sheet. */
export const doorBelow = (id: string): (CaveSpot & { yaw: number }) | undefined => doors.get(id);
