import { ZONES, isDungeon, lineOfSightBlocked, type WireDungeon } from '@frontier/shared';
import type { ClientEntity, ClientState } from '../../contracts.ts';
import { createDungeonCollision, type DungeonCollision } from '../../game/party/dungeonCollision.ts';

/**
 * Indoors, who is behind a wall is nobody's business yet: no plate, no dot on the round map. Whoever is
 * fighting is always shown. Outdoors everybody is seen. Asked for every body every frame, answered a few times a second.
 */
const ASK_EVERY_MS = 220;

export function createSight(state: ClientState): (e: ClientEntity) => boolean {
  let walls: DungeonCollision | null = null, of: WireDungeon | null = null, zone = '';
  const known = new Map<number, { at: number; seen: boolean }>();
  return (e) => {
    if (!state.dungeon || !isDungeon(state.dungeon.id)) { if (walls) { walls = null; known.clear(); } return true; }
    if (e.isSelf || e.state === 'combat' || e.id === state.targetId) return true;
    const now = performance.now(), was = known.get(e.id), me = state.me;
    if (!me || (was && now - was.at < ASK_EVERY_MS)) return was?.seen ?? true;
    if (!walls || zone !== state.dungeon.id) { zone = state.dungeon.id; walls = createDungeonCollision(ZONES[state.dungeon.id]); of = null; known.clear(); }
    if (of !== state.dungeon) { of = state.dungeon; walls.apply(of); }
    const seen = !lineOfSightBlocked(walls.world, me.x, me.z, e.x, e.z);
    if (known.size > 300) known.clear();
    // Spread out, so that a hall full of people is not asked about in one frame.
    known.set(e.id, { at: now - (e.id % 7) * 12, seen });
    return seen;
  };
}
