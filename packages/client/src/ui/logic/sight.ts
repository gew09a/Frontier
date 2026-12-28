import { onSheet, ZONES, isDungeon, lineOfSightBlocked, type DungeonId, type WireDungeon } from '@frontier/shared';
import type { ClientEntity, ClientState } from '../../contracts.ts';
import { landCollision } from '../../game/landCollision.ts';
import { valeCollision } from '../../game/valeCollision.ts';
import { createDungeonCollision, type DungeonCollision } from '../../game/party/dungeonCollision.ts';

/**
 * Indoors, who is behind a wall is nobody's business yet: no plate, no dot on the round map. Whoever is
 * fighting is always shown. The same below the land, and through the mouth of a cave. Outdoors everybody is seen. Asked for every body every frame, answered a few times a second.
 */
const ASK_EVERY_MS = 220;

export function createSight(state: ClientState): (e: ClientEntity) => boolean {
  let walls: DungeonCollision | null = null, of: WireDungeon | null = null, zone = '';
  const known = new Map<number, { at: number; seen: boolean }>();
  return (e) => {
    const hall = state.dungeon && isDungeon(state.dungeon.id) ? state.dungeon : null, cave = !hall && state.zone === 'continent' && ((state.me?.sheet ?? 0) > 0 || (e.sheet ?? 0) > 0);
    if (!hall && walls) { walls = null; known.clear(); }
    if (!hall && !cave) return true;
    if (e.isSelf || e.state === 'combat' || e.id === state.targetId) return true;
    const now = performance.now(), was = known.get(e.id), me = state.me;
    if (!me || (was && now - was.at < ASK_EVERY_MS)) return was?.seen ?? true;
    if (hall && (!walls || zone !== hall.id)) { zone = hall.id; walls = createDungeonCollision(ZONES[hall.id as DungeonId], () => state.serverNow()); of = null; known.clear(); }
    if (hall && of !== hall) { of = hall; walls!.apply(of); }
    const seen = !lineOfSightBlocked(hall ? walls!.world : landCollision(), onSheet(me.x, me.sheet), me.z, onSheet(e.x, e.sheet), e.z);
    if (known.size > 300) known.clear();
    // Spread out, so that a hall full of people is not asked about in one frame.
    known.set(e.id, { at: now - (e.id % 7) * 12, seen });
    return seen;
  };
}

/** Closer than this one hears it behind the tree. */
const HEARS_M = 14;
/**
 * The same for plates in Briarvale's woods: whoever stands behind a trunk or a hill has none, or one would meet names and no wolves.
 * It takes two looks to lose somebody and one to find him, so that nothing flickers while both walk. The round map goes on showing them.
 */
export function createPlateSight(state: ClientState, indoors: (e: ClientEntity) => boolean): (e: ClientEntity) => boolean {
  const known = new Map<number, { at: number; missed: number }>();
  return (e) => {
    if (state.zone !== 'briarvale' || e.kind !== 'enemy') return indoors(e);
    const me = state.me;
    if (!me || e.state === 'combat' || e.id === state.targetId || e.id === state.hoverId || Math.hypot(e.x - me.x, e.z - me.z) < HEARS_M) return true;
    const now = performance.now(), was = known.get(e.id);
    if (was && now - was.at < ASK_EVERY_MS) return was.missed < 2;
    const hidden = lineOfSightBlocked(valeCollision(), onSheet(me.x, me.sheet), me.z, onSheet(e.x, e.sheet), e.z), missed = hidden ? Math.min(2, (was?.missed ?? 1) + 1) : 0;
    if (known.size > 300) known.clear();
    known.set(e.id, { at: now - (e.id % 7) * 12, missed });
    return missed < 2;
  };
}

/** So many looks in a row without seeing it before a place is lost: a trunk one walks past is not a wall. */
const LOST_AFTER = 4;
/** The same for things that lie still, on the open land. Asked for each of them whenever somebody looks round, not in every picture. */
export function createPlaceSight(state: ClientState): (id: string, x: number, z: number) => boolean {
  const missed = new Map<string, number>();
  return (id, x, z) => {
    const me = state.me, world = state.zone === 'briarvale' ? valeCollision() : state.zone === 'continent' ? landCollision() : null;
    if (!me || !world) return true;
    if (!lineOfSightBlocked(world, me.x, me.z, x, z)) { missed.set(id, 0); return true; }
    if (missed.size > 300) missed.clear();
    const n = Math.min(LOST_AFTER, (missed.get(id) ?? LOST_AFTER) + 1);
    missed.set(id, n);
    return n < LOST_AFTER;
  };
}
