import type { Collider } from '../world.ts';
import type { ScatterProp } from '../frontier/layout.ts';
import { cellScatter } from './index.ts';

/**
 * What people have put on the land, cell by cell: walls, houses, wells, wrecks. Whoever builds
 * something that is always there registers a source here, once, when their module is loaded, so that
 * server, prediction and pictures all know of it. What comes and goes while the game runs (a town that
 * grows) is not for here: see `LandCollision.put`.
 *
 * A collider belongs to the cell its middle lies in, and reaches at most 60 m from there.
 */
export interface StructureSource {
  /** Pure: the same list, in the same order, whenever and wherever it is asked. Null: nothing here. */
  colliders(cx: number, cz: number): readonly Collider[] | null;
  /** Wild trees and rocks here have made way. `r` is how much room the thing at (x, z) takes. */
  clears?(x: number, z: number, r: number): boolean;
}

const sources = new Map<string, StructureSource>();
let ordered: readonly StructureSource[] = [];

export function registerStructures(id: string, source: StructureSource): void {
  sources.set(id, source);
  // By name, not by who came first: the order of the colliders has to be the same on both sides.
  ordered = [...sources.keys()].sort().map((k) => sources.get(k)!);
}

/** What always stands in this cell. */
export function cellStructures(cx: number, cz: number): Collider[] {
  const out: Collider[] = [];
  for (const s of ordered) { const list = s.colliders(cx, cz); if (list) out.push(...list); }
  return out;
}

/** The trees and rocks that are really there: what grows in the cell, without what had to make way. Draw this, not `cellScatter`. */
export function standingScatter(cx: number, cz: number): readonly ScatterProp[] {
  const all = cellScatter(cx, cz), clearing = ordered.filter((s) => s.clears);
  return clearing.length === 0 ? all : all.filter((p) => !clearing.some((s) => s.clears!(p.x, p.z, p.r)));
}
