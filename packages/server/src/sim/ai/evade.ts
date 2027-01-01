import { goalFor } from './caveWay.ts';
import { sheetOf, trueDx, clearThreat } from '@frontier/shared';
import { onEnemyGaveUp } from '../../world/events.ts';
import { removeAuras } from '../combat/auras.ts';
import { stopCasting } from '../combat/stopCasting.ts';
import { dismissSummons } from '../combat/summon.ts';
import { cancelTelegraphs } from '../combat/telegraphs.ts';
import type { EnemyEntity } from '../entities.ts';
import { nearbySafe } from '../safe.ts';
import { emitAt, girth, removeEntity, type Zone } from '../zone.ts';
import { leavePlace } from './place.ts';
import { steerToward } from './steering.ts';
import { stopMoving, type AiState } from './types.ts';

/** Fraction of normal speed while running home. Above 1: nobody can chase it for free hits. */
const EVADE_PACE = 1.6;
const HOME_DIST = 0.6;
/** Something is in the way: after this long it simply appears at home. */
const EVADE_TIMEOUT_MS = 10_000;

/** Give up: immune, straight home, back to full strength, everything about the fight forgotten. */
export const evadeState: AiState = {
  enter(zone, e) {
    onEnemyGaveUp(zone, e);
    leavePlace(zone, e);
    stopCasting(zone, e, 'cancelled');
    cancelTelegraphs(zone, e.id, true);
    clearThreat(e.threat);
    e.credit.clear();
    e.victorious = false;
    e.ai.rush = 0;
    e.target = null;
    e.state = 'evade';
    removeAuras(zone, e, (a) => !a.def.innate);
    e.ai.until = zone.now + EVADE_TIMEOUT_MS;
    emitAt(zone, { e: 'evade', id: e.id, ...(e.ai.quits ? { why: e.ai.quits } : {}) }, e.move.x, e.move.z);
    e.ai.quits = null;
    dismissSummons(zone, e);
  },
  tick(zone, e) {
    // Adds have no home of their own, and neither has anyone whose camp or siege is gone.
    if (e.summoner !== null || e.slot?.retired || e.march?.siege === null) { removeEntity(zone, e.id); return null; }
    const { ai, move, home } = e;
    const dist = Math.hypot(trueDx(move.x, home.x), home.z - move.z) + (sheetOf(move.x) === sheetOf(home.x) ? 0 : HOME_DIST);
    if (dist < HOME_DIST || zone.now >= ai.until) {
      // Set down there, and known to be there: whoever is looked for where he was sleeps for good.
      if (dist >= HOME_DIST) { move.x = home.x; move.z = home.z; move.y = zone.collision.height(home.x, home.z); zone.grid.update(e); }
      recover(e);
      return 'idle';
    }
    const to = zone.dungeon?.way(e, home.x, home.z) ?? goalFor(zone, move.x, move.z, home.x, home.z), dir = steerToward(zone.collision, move.x, move.z, to.x, to.z, girth(zone, e), ai.side, nearbySafe(zone, move.x, move.z));
    ai.side = dir.side;
    ai.wishX = dir.x;
    ai.wishZ = dir.z;
    ai.wishPace = EVADE_PACE;
    ai.lookYaw = Math.atan2(dir.x, dir.z);
    return null;
  },
};

function recover(e: EnemyEntity): void {
  stopMoving(e.ai);
  e.hp = e.stats.maxHp;
  e.state = 'idle';
  e.cooldowns.clear();
  e.spent.clear();
  e.nextAbilityAt = 0;
  e.lockedUntil = 0;
  e.guardDamage = 0;
}
