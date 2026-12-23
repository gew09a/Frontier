import type { Built } from '../continent/collision.ts';
import { siteById } from '../continent/index.ts';
import type { Collider } from '../world.ts';
import { DUNGEONS, DUNGEON_IDS, type DungeonId } from './index.ts';

/**
 * Where the dungeons open into the country. A door stands in the middle of its site and looks along the
 * site's yaw; both sides put the same walls there, under the same name (see LandCollision.put).
 */
export interface DungeonDoor { id: DungeonId; key: string; x: number; z: number; yaw: number; built: Built }

/** People who come out stand this far in front of the door. */
export const DOORSTEP_M = 7;
/** Trees make way for the front of the building and for whoever arrives. */
const CLEAR_M = 17;

/** The front of a ruin: a gable with a doorway, a stump of a tower on its left hand. x to the right, z forward. */
const FRONT: readonly ({ x: number; z: number; hx: number; hz: number; h: number } | { x: number; z: number; r: number; h: number })[] = [
  { x: -3.7, z: -0.5, hx: 2, hz: 0.75, h: 9 }, { x: 3.7, z: -0.5, hx: 2, hz: 0.75, h: 8 }, { x: 0, z: -2.2, hx: 1.9, hz: 0.6, h: 8 }, { x: -7.4, z: -1.6, r: 2.1, h: 13 }, { x: 5.4, z: -4.2, hx: 0.6, hz: 3.4, h: 5 }, { x: -5.6, z: -5.4, hx: 0.6, hz: 2.4, h: 5 },
];

export function dungeonDoors(): DungeonDoor[] {
  return DUNGEON_IDS.flatMap((id): DungeonDoor[] => {
    const site = siteById(DUNGEONS[id].site);
    if (!site) return [];
    const { x, z, yaw } = site, s = Math.sin(yaw), c = Math.cos(yaw);
    const colliders = FRONT.map((q): Collider => { const at = { x: x + q.x * c + q.z * s, z: z - q.x * s + q.z * c, h: q.h, tag: 'ruin' }; return 'r' in q ? { k: 'circle', ...at, r: q.r } : { k: 'box', ...at, hx: q.hx, hz: q.hz, yaw }; });
    return [{ id, key: `door:${id}`, x, z, yaw, built: { colliders, clears: [{ x, z, r: CLEAR_M }] } }];
  });
}
