import { DEEP, graspedFor, isCaught } from '@frontier/shared/frontline';
import { edgeDistance } from '../combat/rules.ts';
import type { EnemyEntity, Entity, PlayerEntity } from '../entities.ts';
import { nearbySafe } from '../safe.ts';
import { girth, type Zone } from '../zone.ts';
import { steerToward } from './steering.ts';
import { stopMoving, type AiState } from './types.ts';

/**
 * Somebody runs for help (the second world, "behind the lines": world/frontline/deep/runner.ts says who, where to, and what comes of it). Here are only his
 * legs: he blows his horn, then he runs, looks at nobody and strikes nobody. A slow or a stun holds him back; somebody at his back ends it: then he fights.
 */
export interface RunOrder {
  way: readonly { x: number; z: number }[]; next: number;
  /** Until then he stands and blows. */ hornUntil: number; /** Whom he has seen, and where: he looks there while he blows. */ saw: { x: number; z: number };
  /** Somebody has been at his back for so long. */ held: number; lastAt: number;
  /** No nearer to the next point since. */ best: number; bestAt: number;
  /** He has had to stop: why. The part takes it from there. */ ended: 'caught' | 'there' | 'stuck' | null;
}
export const RUNNING = new WeakMap<EnemyEntity, RunOrder>();
/** Asked for everybody who has just seen somebody and is about to go for him: true, he does something else. */
export const NOTICES: ((zone: Zone, e: EnemyEntity, foe: PlayerEntity) => boolean)[] = [];

const POINT_M = 3, /** Stunned he has no thoughts: so much of it counts as time in which somebody was at his back. */ STUNNED_MS = 1500;
const near: Entity[] = [];
export const runsState: AiState = {
  enter(zone, e) { stopMoving(e.ai); e.ai.rush = 0; e.ai.side = 0; e.state = 'combat'; const r = RUNNING.get(e); if (r) { r.lastAt = zone.now; r.best = Infinity; r.bestAt = zone.now; } },
  tick(zone, e) {
    const r = RUNNING.get(e); if (r?.ended === 'stuck') { stopMoving(e.ai); e.ai.usefulAt = r.lastAt = zone.now; return null; } if (!r || r.ended) return e.threat.entries.size > 0 ? 'chase' : 'evade';
    const { ai, move } = e, dt = zone.now - r.lastAt; r.lastAt = zone.now; ai.usefulAt = ai.provokedAt = ai.reachedAt = zone.now;
    let gap = Infinity; for (const o of zone.grid.query(move.x, move.z, DEEP.run.graspM + 2, near)) if (o.kind === 'player' && o.state !== 'dead') gap = Math.min(gap, edgeDistance(o, e));
    // While he blows nobody has caught him yet: whoever is there already has him as soon as he turns his back.
    if (zone.now < r.hornUntil) { stopMoving(ai); ai.lookYaw = Math.atan2(r.saw.x - move.x, r.saw.z - move.z); return null; }
    r.held = graspedFor(r.held, gap, Math.min(dt, STUNNED_MS));
    if (isCaught(r.held)) { r.ended = 'caught'; return e.threat.entries.size > 0 ? 'chase' : 'evade'; }
    const to = r.way[r.next]; if (!to) { r.ended = 'there'; return null; }
    const d = Math.hypot(to.x - move.x, to.z - move.z); if (d < POINT_M) { r.next++; r.best = Infinity; r.bestAt = zone.now; return null; }
    if (d < r.best - 0.3 || e.mods.speed < 0.3) { r.best = d; r.bestAt = zone.now; } else if (zone.now - r.bestAt > DEEP.run.stuckMs) { r.ended = 'stuck'; return null; }
    const dir = steerToward(zone.collision, move.x, move.z, to.x, to.z, girth(zone, e), ai.side, nearbySafe(zone, move.x, move.z));
    ai.side = dir.side; ai.wishX = dir.x; ai.wishZ = dir.z; ai.wishPace = dir.x === 0 && dir.z === 0 ? 0 : DEEP.run.mps / Math.max(1, e.def.speed); ai.rush = 0;
    if (ai.wishPace > 0) ai.lookYaw = Math.atan2(dir.x, dir.z);
    return null;
  },
};
