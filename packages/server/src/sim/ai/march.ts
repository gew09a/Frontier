import { emitFire } from '../combat/effects.ts';
import { distance } from '../combat/rules.ts';
import type { EnemyEntity, Entity, NpcEntity } from '../entities.ts';
import { nearbySafe } from '../safe.ts';
import type { Zone } from '../zone.ts';
import { steerToward } from './steering.ts';
import { stopMoving, type AiState, type March } from './types.ts';

/** A purposeful walk: faster than strolling, slower than a charge. */
const MARCH_PACE = 0.62;
/** m/s, for all kinds alike: a patrol stays together. */
const PATROL_SPEED = 2.4;
const WAYPOINT_M = 2;
/** No closer to the waypoint for this long: take the next one. */
const STUCK_MS = 3500;
/** From the gate they still reach the guard behind it. */
const TAUNT_REACH_M = 9;

const near: Entity[] = [];

/** Waypoint, shifted to this soldier's file. */
function goal(m: March): { x: number; z: number } {
  const p = m.path[m.next]!, q = m.path[m.next - 1] ?? p;
  const yaw = Math.atan2(p.x - q.x, p.z - q.z);
  return { x: p.x + Math.cos(yaw) * m.aside, z: p.z - Math.sin(yaw) * m.aside };
}

/** Walk the road to a besieged town, then stand outside its gate and pick a fight with the guard. */
export const marchState: AiState = {
  enter(zone, e) {
    e.ai.bestDist = Infinity;
    e.ai.bestAt = zone.now;
  },
  tick(zone, e) {
    const { ai, move, march } = e;
    if (!march) return 'idle';
    // Wherever a fight interrupts it, the march goes on from there and not from where it began.
    e.home.x = move.x;
    e.home.z = move.z;
    if (march.arrived) { harass(zone, e); return null; }
    const to = goal(march), dist = Math.hypot(to.x - move.x, to.z - move.z);
    if (dist < ai.bestDist - 0.1) { ai.bestDist = dist; ai.bestAt = zone.now; }
    if (dist < WAYPOINT_M || zone.now - ai.bestAt > STUCK_MS) {
      ai.bestDist = Infinity;
      ai.bestAt = zone.now;
      if (++march.next < march.path.length) return null;
      if (march.patrol) { march.path = [...march.path].reverse(); march.next = 1; return null; }
      march.arrived = true;
      stopMoving(ai);
      return null;
    }
    const dir = steerToward(zone.collision, move.x, move.z, to.x, to.z, e.radius, ai.side, nearbySafe(zone, move.x, move.z));
    ai.side = dir.side;
    ai.wishX = dir.x;
    ai.wishZ = dir.z;
    ai.wishPace = march.patrol ? PATROL_SPEED / e.def.speed : MARCH_PACE;
    if (dir.x !== 0 || dir.z !== 0) ai.lookYaw = Math.atan2(dir.x, dir.z);
    return null;
  },
};

/** For show and for the guards: whoever swings at the gate counts as fighting, so they shoot back. */
function harass(zone: Zone, e: EnemyEntity): void {
  let guard: NpcEntity | null = null;
  for (const o of zone.grid.query(e.move.x, e.move.z, TAUNT_REACH_M, near)) if (o.kind === 'npc' && o.role === 'guard' && (!guard || distance(e, o) < distance(e, guard))) guard = o;
  e.state = 'combat';
  if (guard) e.ai.lookYaw = Math.atan2(guard.move.x - e.move.x, guard.move.z - e.move.z);
  if (zone.now < e.nextSwingAt) return;
  e.nextSwingAt = zone.now + e.def.auto.intervalMs * (0.9 + zone.rng() * 0.5);
  if (guard) emitFire(zone, e, null, guard.id, zone.now + e.def.auto.impactDelayMs);
}
