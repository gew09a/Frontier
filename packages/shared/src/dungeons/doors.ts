import type { Built } from '../continent/collision.ts';
import { siteById } from '../continent/index.ts';
import type { Collider } from '../world.ts';
import { frontOf } from './fronts.ts';
import { DUNGEONS, DUNGEON_IDS, isDungeon, type DungeonId } from './index.ts';

/**
 * Where the dungeons open into the country. A door stands in the middle of its site and looks along the
 * site's yaw; both sides put the same walls there, under the same name (see LandCollision.put).
 */
export interface DungeonDoor { id: DungeonId; key: string; x: number; z: number; yaw: number; built: Built }

/** People who come out stand this far in front of the door. */
export const DOORSTEP_M = 7;
/** Before a door that stands by itself in the land no tree hides it from the road: so far beyond its own clearing, and so wide. */
const SEEN = [{ out: 5, r: 11 }, { out: 19, r: 9 }] as const;
/** Where the door is by which one gets in there: a site of the land, or a spot of its own. Two places behind one door: the other one's. */
export function doorPlace(id: DungeonId): { x: number; z: number; yaw: number } | undefined { const { at, site } = DUNGEONS[id]; return at ?? (site !== id && isDungeon(site) ? DUNGEONS[site].at : undefined) ?? siteById(site); }
export function dungeonDoors(): DungeonDoor[] {
  return DUNGEON_IDS.flatMap((id): DungeonDoor[] => {
    const def = DUNGEONS[id], site = def.site !== id && isDungeon(def.site) ? undefined : doorPlace(id);
    if (!site) return [];
    const { x, z, yaw } = site, s = Math.sin(yaw), c = Math.cos(yaw), front = frontOf(def.front ?? id);
    const colliders = front.walls.map((q): Collider => { const at = { x: x + q.x * c + q.z * s, z: z - q.x * s + q.z * c, h: q.h, tag: 'ruin' }; return 'r' in q ? { k: 'circle', ...at, r: q.r } : { k: 'box', ...at, hx: q.hx, hz: q.hz, yaw: yaw + (q.yaw ?? 0) }; });
    return [{ id, key: `door:${id}`, x, z, yaw, built: { colliders, clears: [{ x, z, r: front.clear }, ...(def.at ? SEEN.map(({ out, r }) => ({ x: x + s * (front.clear + out), z: z + c * (front.clear + out), r })) : [])] } }];
  });
}
