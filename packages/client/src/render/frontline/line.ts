import type { Structure } from '@frontier/shared';
import { structureFeed } from '../env/continent/feed.ts';

/** The line of the Vhar, for the picture: what is new rises while one looks, what is gone sinks. `ground` is whoever knows how it stands (game/lineGround.ts). */
export interface LineGround { cell(cx: number, cz: number): readonly Structure[]; clears(cx: number, cz: number): readonly { x: number; z: number; r: number }[]; watch(fn: (x: number, z: number, r: number) => void): unknown }
export function showLine(ground: LineGround, id = 'front line'): void {
  structureFeed.add({ id, structures: (cx, cz) => ground.cell(cx, cz), clears: (cx, cz) => ground.clears(cx, cz) });
  ground.watch((x, z, r) => { structureFeed.invalidateAround(x, z, r); });
}
