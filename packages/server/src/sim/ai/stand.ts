import { livingPlayer } from '../combat/rules.ts';
import type { EnemyEntity, PlayerEntity } from '../entities.ts';
import type { Zone } from '../zone.ts';
import { enemySwing } from '../combat/autoAttack.ts';
import { isRanged, walkTo } from './fight.ts';
import { foeAtHand } from './senses.ts';
import { isBeyond, stopMoving, type AiState } from './types.ts';

/**
 * Somebody who has been given a place (`e.stand`): he runs there, gets up on it if it is a high one, and fights whoever comes within reach of it, over a fence as well. He runs after nobody,
 * and he does not give up because nobody can be got at; whoever has given him the place says when it is over. Who does so: world/frontline/outposts/defend.ts.
 */
const THERE_M = 0.8, /** To the foot of a ladder he only comes so near. */ LADDER_M = 3.2, /** So long without getting nearer, and he stops; after as long again he tries it round the other side. */ STUCK_MS = 2000, /** Whoever has found no better way climbs up from so far. */ CLIMBS_M = 6.5;
export const standState: AiState = {
  enter(zone, e) { e.state = 'combat'; e.ai.bestDist = Infinity; e.ai.bestAt = zone.now; },
  tick(zone, e) {
    const { ai, move, stand: s } = e; if (!s) return e.threat.entries.size ? 'chase' : 'evade'; ai.usefulAt = ai.provokedAt = ai.reachedAt = zone.now; e.lastCombatAt = zone.now;
    const foe = foeAtHand(zone, e, s), d = Math.hypot(s.x - move.x, s.z - move.z), there = e.perch !== undefined || d < THERE_M;
    // Over the works he strikes from where he stands.
    if (foe && there && s.over !== undefined && !isRanged(e) && isBeyond(s, foe.move)) { stopMoving(ai); ai.lookYaw = Math.atan2(foe.move.x - move.x, foe.move.z - move.z); enemySwing(zone, e, foe); return null; }
    // On his way to a high place he does not stop for anybody who is not in his way.
    if (foe && (there || (s.up === undefined && Math.hypot(foe.move.x - move.x, foe.move.z - move.z) < e.def.preferredRange + 1.5))) return 'chase';
    if (!there && zone.now - ai.bestAt < STUCK_MS) { if (d < ai.bestDist - 0.1) { ai.bestDist = d; ai.bestAt = zone.now; } if (s.up === undefined || d > LADDER_M) { ai.rush = Math.min(1, ai.rush + 0.1); walkTo(zone, e, s.x, s.z, 1); if (ai.wishPace > 0) ai.lookYaw = Math.atan2(ai.wishX, ai.wishZ); return null; } }
    stopMoving(ai); if (!there && zone.now - ai.bestAt > STUCK_MS * 2) { ai.bestDist = Infinity; ai.bestAt = zone.now; ai.side = ai.side === 1 ? -1 : 1; } if (s.up !== undefined && e.perch === undefined && d <= (zone.now - ai.bestAt < STUCK_MS ? LADDER_M : CLIMBS_M)) { move.x = s.x; move.z = s.z; e.perch = move.y = zone.collision.height(s.x, s.z) + s.up; zone.grid.update(e); }
    const at = nearestOf(zone, e); if (!at) return 'evade'; ai.lookYaw = Math.atan2(at.move.x - move.x, at.move.z - move.z); return null;
  },
};
function nearestOf(zone: Zone, e: EnemyEntity): PlayerEntity | null { let best: PlayerEntity | null = null, m = Infinity; for (const id of e.threat.entries.keys()) { const p = livingPlayer(zone, id); if (!p) continue; const d = Math.hypot(p.move.x - e.move.x, p.move.z - e.move.z); if (d < m) { m = d; best = p; } } return best; }
