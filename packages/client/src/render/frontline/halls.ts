import type { Structure } from '@frontier/shared';
import { structureFeed } from '../env/continent/feed.ts';

/** Fires, carts and banners before the doors of the halls, the pickets and our siege camps, for the picture: what is new rises while one looks, what is gone sinks. `yards` is whoever knows how they stand (game/hallGround.ts, game/warYards.ts). */
export interface HallYards { cell(cx: number, cz: number): readonly Structure[]; clears?(cx: number, cz: number): readonly { x: number; z: number; r: number }[]; watch(fn: (x: number, z: number) => void): void; readonly reach: number }
export function showHalls(yards: HallYards, id = 'front halls'): void {
  structureFeed.add({ id, structures: (cx, cz) => yards.cell(cx, cz), ...(yards.clears ? { clears: (cx: number, cz: number) => yards.clears!(cx, cz) } : {}) });
  yards.watch((x, z) => { structureFeed.invalidateAround(x, z, yards.reach); });
}
