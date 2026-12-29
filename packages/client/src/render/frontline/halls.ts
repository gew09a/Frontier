import type { Structure } from '@frontier/shared';
import { structureFeed } from '../env/continent/feed.ts';

/** Fires, carts and banners before the doors of the halls, for the picture: what is new rises while one looks, what is gone sinks. `yards` is whoever knows how they stand (game/hallGround.ts). */
export interface HallYards { cell(cx: number, cz: number): readonly Structure[]; watch(fn: (x: number, z: number) => void): void; readonly reach: number }
export function showHalls(yards: HallYards): void {
  structureFeed.add({ id: 'front halls', structures: (cx, cz) => yards.cell(cx, cz) });
  yards.watch((x, z) => { structureFeed.invalidateAround(x, z, yards.reach); });
}
