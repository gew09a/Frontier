import { getsUp } from '@frontier/shared';
import type { EnemyEntity, Entity } from '../entities.ts';
import { nearbySafe } from '../safe.ts';
import { girth, terrain, type Zone } from '../zone.ts';
import { herdStep, stirs, takeUp } from './pastime.ts';
import { isClear, steerToward } from './steering.ts';
import { stopMoving, type AiState } from './types.ts';

/** Calm movement is a stroll; chasing (M2) uses pace 1. The contrast is what sells aggro. */
const ROAM_PACE = 0.45;
const PAUSE_MIN_MS = 1500;
const PAUSE_MAX_MS = 5000;
const ARRIVE_DIST = 0.12;
/** Start easing off this far from the goal. */
const SLOW_DIST = 0.7;
const STUCK_MS = 900;
/** Curious mobs glance at players this close. Pure body language, not aggro. */
const NOTICE_RADIUS = 11;

const nearby: Entity[] = [];

function pickLook(zone: Zone, e: EnemyEntity): void {
  const { ai, move } = e;
  ai.nextLookAt = zone.now + 900 + zone.rng() * 1900;
  if (zone.players.size > 0 && zone.rng() < 0.35) {
    for (const o of zone.grid.query(move.x, move.z, NOTICE_RADIUS, nearby)) {
      if (o.kind !== 'player' || o.state === 'dead') continue;
      ai.lookYaw = Math.atan2(o.move.x - move.x, o.move.z - move.z);
      return;
    }
  }
  ai.lookYaw = move.yaw + (zone.rng() * 2 - 1) * 1.3;
}

export const idleState: AiState = {
  enter(zone, e) {
    stopMoving(e.ai);
    e.ai.until = zone.now + PAUSE_MIN_MS + zone.rng() * (PAUSE_MAX_MS - PAUSE_MIN_MS);
    // Settle first, then look: turning on the same frame it stops reads as robotic.
    e.ai.lookYaw = e.move.yaw;
    e.ai.nextLookAt = zone.now + 400 + zone.rng() * 900;
    takeUp(zone, e);
  },
  tick(zone, e) {
    // A fight on the way is over: back in line.
    if (e.march) return 'march';
    if (e.ai.doing === 'buried') { stirs(zone, e); return null; }
    if (zone.now >= e.ai.nextLookAt) pickLook(zone, e);
    return e.roam > 0 && zone.now >= e.ai.until ? 'roam' : null;
  },
};

function pickGoal(zone: Zone, e: EnemyEntity): boolean {
  // Prefer a walk worth taking, but accept short ones for enemies with a tiny patch.
  const minTravel = Math.min(1.2, e.roam * 0.6);
  const safe = nearbySafe(zone, e.home.x, e.home.z, e.roam + 3), herd = herdStep(zone, e), reach = herd ? e.roam * 0.55 : e.roam;
  for (let i = 0; i < 8; i++) {
    const a = zone.rng() * Math.PI * 2;
    const d = Math.sqrt(zone.rng()) * reach;
    const x = e.home.x + (herd?.x ?? 0) + Math.sin(a) * d, z = e.home.z + (herd?.z ?? 0) + Math.cos(a) * d;
    if (Math.hypot(x - e.move.x, z - e.move.z) < minTravel) continue;
    if (!isClear(zone.collision, x, z, e.radius + 0.15, safe)) continue;
    // There and back again: nobody strolls down a wall he does not get up.
    const land = terrain(zone, e); if (!getsUp(land, e.move.x, e.move.z, x, z) || !getsUp(land, x, z, e.move.x, e.move.z)) continue;
    e.ai.goalX = x;
    e.ai.goalZ = z;
    return true;
  }
  return false;
}

export const roamState: AiState = {
  enter(zone, e) {
    const { ai, move } = e;
    if (!pickGoal(zone, e)) { ai.goalX = move.x; ai.goalZ = move.z; }
    ai.bestDist = Infinity;
    ai.bestAt = zone.now;
  },
  tick(zone, e) {
    const { ai, move } = e;
    const dist = Math.hypot(ai.goalX - move.x, ai.goalZ - move.z);
    if (dist < ARRIVE_DIST) return 'idle';
    if (dist < ai.bestDist - 0.05) { ai.bestDist = dist; ai.bestAt = zone.now; }
    // Give up instead of rubbing against a rock or a friend.
    else if (zone.now - ai.bestAt > STUCK_MS) return 'idle';

    const dir = steerToward(zone.collision, move.x, move.z, ai.goalX, ai.goalZ, girth(zone, e), ai.side, nearbySafe(zone, move.x, move.z));
    ai.side = dir.side;
    ai.wishX = dir.x;
    ai.wishZ = dir.z;
    ai.wishPace = ROAM_PACE * Math.min(1, 0.25 + 0.75 * (dist / SLOW_DIST));
    if (dir.x !== 0 || dir.z !== 0) ai.lookYaw = Math.atan2(dir.x, dir.z);
    return null;
  },
};
