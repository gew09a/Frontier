import { createUnderland, digCave, type CaveDef, type CaveZone, type Underland } from './index.ts';

/** Every cave there is. A new one is a line here (docs/CAVES.md). */
export const CAVES: readonly CaveDef[] = [];

const dug = new Map<CaveZone, Underland | null>();
/** What lies under a land, worked out when somebody first asks. Null: nothing. */
export function underlandOf(zone: CaveZone, land: (x: number, z: number) => number): Underland | null {
  let u = dug.get(zone);
  if (u === undefined) { const mine = CAVES.filter((c) => c.zone === zone); dug.set(zone, u = mine.length ? createUnderland(mine.map((c) => digCave(c, land)), land) : null); }
  return u;
}
/** The land has been put in place of the made-up one: dig again. */
export function forgetUnderland(): void { dug.clear(); }
