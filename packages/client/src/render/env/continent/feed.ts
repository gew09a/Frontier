import { addAll, CELL_M, type Home, type Structure } from '@frontier/shared';
import type { StyleId } from '../kit/city/culture.ts';
import type { KitId } from '../kit/structures.ts';
import type { Yard } from './ways.ts';

/**
 * Who has built what, for the picture. Realm data, settlements and whoever comes after them each add
 * a source; the scenery asks all of them, cell by cell, when somebody comes near, and again when a
 * source says that something has changed. Works before the scenery exists and across leaving it.
 */
export interface Built extends Structure {
  /** Another model than the one its kind has (see KitId). It must have the same footprint. */
  look?: KitId;
  /** Metres it stands above or below the ground there. Left out: on the lowest ground under it. */
  lift?: number;
  /** Height of its floor above the sea, for whoever has worked that out already. */
  y?: number;
  /** One can go in, and whoever put it there has worked out its floor. `look` is the shell, then. */
  home?: Home;
  /** How this country builds: its footing and its steps are to match. Given for the towns of the realm, where people hang things from the houses. */
  style?: StyleId;
  /** Rise per metre along its own x and z: walls, fences and fields lie on a slope as it is. */
  lean?: number; tilt?: number;
}
export interface StructureSource {
  readonly id: string;
  /**
   * What stands in this cell now: everything whose middle lies in it. Called when the cell comes into
   * view and after `invalidate`, never per frame. Things are told apart by kind, look and place, so what
   * is in the list before and after stays untouched, what is new rises, what is gone sinks. `afar`: somebody
   * looks from so far that small things and a hand's breadth of height do not count; whoever would have to work
   * long for those may leave them out, and says so in `rough`.
   */
  structures(cx: number, cz: number, afar?: boolean): readonly Built[];
  /** Whether there is more to a cell than `structures` says from afar. */
  rough?(cx: number, cz: number): boolean;
  /** Work out what `structures` will need, for as long as `late` says no: a whole town at once would stop the picture. False if there is more to do. */
  prepare?(cx: number, cz: number, late: () => boolean): boolean;
  /** Circles in which trees have to make way, for things that were built while the game runs. What cellGround() has cleared already need not be here. */
  clears?(cx: number, cz: number): readonly { x: number; z: number; r: number }[];
  /** Beaten or paved ground, all there is. */
  yards?(): readonly Yard[];
}
export type FeedChange = { cx: number; cz: number } | null;

const sources = new Map<string, StructureSource>(), watching = new Set<(c: FeedChange) => void>();
export const structureFeed = {
  /** Goes up when a source has found more beaten ground while somebody asked it for a cell. */
  trodden: 0,
  /** Adding a source with a known id replaces it. */
  add(s: StructureSource): void { sources.set(s.id, s); for (const w of watching) w(null); },
  remove(id: string): void { if (sources.delete(id)) for (const w of watching) w(null); },
  prepare(cx: number, cz: number, late: () => boolean): boolean { for (const s of sources.values()) if (s.prepare && !s.prepare(cx, cz, late)) return false; return true; },
  rough(cx: number, cz: number): boolean { for (const s of sources.values()) if (s.rough?.(cx, cz)) return true; return false; },
  /** Something in this cell is different now. Cheap: call it once per cell that changed. Without a cell: everything may be. */
  invalidate(cx?: number, cz?: number): void { const c = cx === undefined || cz === undefined ? null : { cx, cz }; for (const w of watching) w(c); },
  /** The same, for a place in metres and everything within r. */
  invalidateAround(x: number, z: number, r: number): void { for (let j = Math.floor((z - r) / CELL_M); j <= Math.floor((z + r) / CELL_M); j++) for (let i = Math.floor((x - r) / CELL_M); i <= Math.floor((x + r) / CELL_M); i++) structureFeed.invalidate(i, j); },
  watch(fn: (c: FeedChange) => void): () => void { watching.add(fn); return () => { watching.delete(fn); }; },
  all: (): Iterable<StructureSource> => sources.values(),
  /** All of it from everybody: more than a hundred thousand. */
  yards(): Yard[] { const all: Yard[] = []; for (const s of sources.values()) if (s.yards) addAll(all, s.yards()); return all; },
};
