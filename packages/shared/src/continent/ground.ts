import type { Collider } from '../world.ts';
import type { ScatterProp } from '../frontier/layout.ts';
import { cellScatter } from './index.ts';

/**
 * What stands on the ground of one cell and never changes while the game runs: trees and rocks that
 * have been left standing, and whatever people have built. One answer for everybody: people walk round
 * it, enemies too, and it is what gets drawn.
 */
export interface CellGround {
  /** Trees and rocks, without those that had to make way for something. */
  scatter: readonly ScatterProp[];
  /** Walls, houses, wrecks. A collider belongs to the cell its middle lies in, and reaches at most 60 m from there. */
  colliders: readonly Collider[];
}
/** Pure: the same answer, in the same order, whenever and wherever it is asked. */
export type CellSource = (cx: number, cz: number) => CellGround;

const NONE: readonly Collider[] = [];
let source: CellSource = (cx, cz) => ({ scatter: cellScatter(cx, cz), colliders: NONE });

/** Planting a cell takes milliseconds, so what has been worked out is kept for a while. The least recently used goes first. */
const cells = new Map<number, CellGround>();
let most = 3000;

/** Who knows what stands in a cell. Set once, when the modules are loaded, the same on both sides. Without anybody: bare country. */
export function setCellSource(fn: CellSource): void { source = fn; cells.clear(); }
/** The land under them has changed. */
export function forgetCells(): void { cells.clear(); }
/** Only under these. */
export function forgetCellsIn(there: (cx: number, cz: number) => boolean): void { for (const k of [...cells.keys()]) if (there(Math.floor(k / 8192) - 4096, (k % 8192) - 4096)) cells.delete(k); }
/** How many cells to remember. A browser looks at a few hundred at a time, a server at whatever its players are near. */
export function keepCells(n: number): void { most = n; }

const keyOf = (cx: number, cz: number): number => (cx + 4096) * 8192 + (cz + 4096);
export const cellIsKnown = (cx: number, cz: number): boolean => cells.has(keyOf(cx, cz));

export function cellGround(cx: number, cz: number): CellGround {
  const key = keyOf(cx, cz);
  let c = cells.get(key);
  if (c) cells.delete(key); else { c = source(cx, cz); makeRoom(); }
  cells.set(key, c);
  return c;
}
/** A worker has worked this cell out already, with the same source on the same land. */
export function offerCell(cx: number, cz: number, c: CellGround): void {
  const key = keyOf(cx, cz);
  if (cells.has(key)) return;
  makeRoom();
  cells.set(key, c);
}
function makeRoom(): void {
  if (cells.size >= most) for (const old of cells.keys()) { cells.delete(old); if (cells.size < most * 0.95) break; }
}

/**
 * Somebody who plants cells in the background: takes an order, and says no when it cannot. The answer
 * comes back through `offerCell`. Without one, cells are planted when they are needed.
 */
export type Planter = (cx: number, cz: number) => boolean;
let planter: Planter | null = null;
export function hirePlanter(p: Planter | null): void { planter = p; }
/** True: it is on its way, look again later. */
export const orderCell = (cx: number, cz: number): boolean => planter !== null && planter(cx, cz);
