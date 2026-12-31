import { emitFire } from '../combat/effects.ts';
import type { EnemyEntity, NpcEntity } from '../entities.ts';
import { girth, type Zone } from '../zone.ts';
import { steerToward } from './steering.ts';
import { requestState, stopMoving, type AiState } from './types.ts';

/**
 * Held up by somebody who is no player: a soldier has got to him, and as long as that one stands he has his hands full. What
 * the blows do to the soldier is for whoever has sent him (world/frontline/war/soldiers.ts); here it is only fought out.
 * Then he remembers whom he was after, or where he was going.
 */
const REACH_M = 2.2, LETS_GO_M = 7;
/** So long he looks round before the next one can hold him. */
const AGAIN_MS = 1500;

export const isHeld = (e: EnemyEntity): boolean => e.ai.state === 'scuffle';
/** Only whoever is one of many: those who lead them, and beasts of size, take no notice of a soldier. */
export function holdUp(zone: Zone, e: EnemyEntity, by: NpcEntity, ms: number, /** Over something that stands between them. */ reach?: number): boolean {
  if (e.def.rank !== 'normal' || e.state === 'dead' || e.state === 'evade' || e.friend || e.casting || e.mods.stunned || isHeld(e) || zone.now < (e.duel?.until ?? -Infinity) + AGAIN_MS) return false;
  e.duel = { by: by.id, until: zone.now + ms, ...(reach !== undefined ? { reach } : {}) };
  requestState(e, 'scuffle');
  return true;
}
export const scuffleState: AiState = {
  enter(_zone, e) { stopMoving(e.ai); e.state = 'combat'; },
  tick(zone, e) {
    const { ai, move } = e, o = e.duel ? zone.npcs.get(e.duel.by) : undefined;
    ai.usefulAt = ai.reachedAt = zone.now; e.lastCombatAt = zone.now;
    const d = o ? Math.hypot(o.move.x - move.x, o.move.z - move.z) : Infinity;
    if (!o || o.state === 'dead' || zone.now >= e.duel!.until || d > LETS_GO_M) { if (e.duel) e.duel.until = Math.min(e.duel.until, zone.now); return e.threat.entries.size > 0 ? 'chase' : e.march ? 'march' : 'idle'; }
    ai.lookYaw = Math.atan2(o.move.x - move.x, o.move.z - move.z);
    if (d > (e.duel!.reach ?? REACH_M) + e.radius) { const dir = steerToward(zone.collision, move.x, move.z, o.move.x, o.move.z, girth(zone, e), ai.side); ai.side = dir.side; ai.wishX = dir.x; ai.wishZ = dir.z; ai.wishPace = 0.8; return null; }
    stopMoving(ai);
    if (zone.now < e.nextSwingAt) return null;
    e.nextSwingAt = zone.now + e.def.auto.intervalMs * (0.95 + zone.rng() * 0.3);
    emitFire(zone, e, null, o.id, zone.now + e.def.auto.impactDelayMs);
    return null;
  },
};
