import { trueDx, COMMANDS_PER_TICK, TICK_MS, resolveCollisions, stepMovement, type MoveCommand } from '@frontier/shared';
import { getMoveSpeed, wrapAngle, type EnemyEntity, type Entity } from '../entities.ts';
import { forEach } from '../faults.ts';
import { nearbySafe } from '../safe.ts';
import { girth, terrain, type Zone } from '../zone.ts';
import { isAsleep } from './sleep.ts';

const DT = TICK_MS / 1000;
/** Pace units per second: about a quarter second to reach a stroll. */
const PACE_ACCEL = 2.2;
/** In a fight they explode into motion instead of strolling off. */
const PACE_ACCEL_COMBAT = 5;
const PACE_DECEL = 6;
/** Personal space beyond touching bodies, and how hard overlap pushes (m/s). */
const SPACING = 0.45;
const SEPARATION_SPEED = 1.6;
/** Turn rate (rad/s): proportional so heads settle into a direction, capped so turns take time. */
const TURN_GAIN = 7;
const TURN_MAX_WALK = 6.5;
const TURN_MAX_IDLE = 2.4;
const TURN_MAX_COMBAT = 11;

const ELBOWS_EVERY_TICKS = 5;

const cmd: MoveCommand = { seq: 0, mx: 0, mz: 0, yaw: 0, jump: false };
const near: Entity[] = [];
const push = { x: 0, z: 0 };

/** Soft push away from other enemies: they shoulder past each other instead of stacking. */
function separation(zone: Zone, e: EnemyEntity): void {
  push.x = 0;
  push.z = 0;
  // 2 m covers the largest neighbour radius in the enemy table.
  for (const o of zone.grid.query(e.move.x, e.move.z, e.radius + 2 + SPACING, near)) {
    if (o === e || o.kind !== 'enemy' || o.state === 'dead') continue;
    const want = e.radius + o.radius + SPACING;
    let dx = e.move.x - o.move.x, dz = e.move.z - o.move.z;
    let d = Math.hypot(dx, dz);
    if (d >= want) continue;
    // Exactly stacked: split along a direction both agree on, by id.
    if (d < 1e-3) { dx = e.id < o.id ? 1 : -1; dz = 0; d = 1; }
    const w = d < e.radius + o.radius ? 1 : (want - d) / SPACING;
    push.x += (dx / d) * w;
    push.z += (dz / d) * w;
  }
  const m = Math.hypot(push.x, push.z);
  // Dead zone: bodies at rest a little too close should not tremble.
  if (m < 0.15) { push.x = 0; push.z = 0; }
  else if (m > 1) { push.x /= m; push.z /= m; }
}

function turnToward(current: number, target: number, max: number): number {
  const diff = wrapAngle(target - current);
  const rate = Math.min(max, Math.abs(diff) * TURN_GAIN);
  return Math.abs(diff) < 0.005 ? target : wrapAngle(current + Math.sign(diff) * Math.min(Math.abs(diff), rate * DT));
}

/**
 * Turns AI wishes into motion through the shared stepMovement, so enemies get the same collision,
 * gravity and dash behaviour as players (Lunge in M2 is just startDash on `e.move`).
 */
export const runEnemyMotion = (zone: Zone): void => forEach(zone, zone.awake, 'moving', moveEnemy);

function moveEnemy(zone: Zone, e: EnemyEntity): void {
  if (isAsleep(zone, e)) return;
  // On its round it is carried along, and pushes nobody aside.
  if (e.led && e.state === 'idle' && e.ai.state === 'idle') return;
  const { ai, move } = e;
  const calm = e.state === 'idle';
  // Pace above 1 (running home) raises the speed cap, because stepMovement clamps input to length 1.
  const speed = getMoveSpeed(e) * Math.max(1, ai.wishPace);
  const full = getMoveSpeed(e);
  if (e.state === 'dead') { ai.wishPace = 0; ai.pace = 0; }

  const walking = ai.wishPace > 0;
  // Turning is free while standing in the open, but not for the stunned, nor against a drawn warning.
  if (e.state !== 'dead' && !e.mods.stunned) move.yaw = turnToward(move.yaw, ai.lookYaw, !calm ? TURN_MAX_COMBAT : walking ? TURN_MAX_WALK : TURN_MAX_IDLE);

  // Whoever stands on a deck does not come down for anybody.
  if (e.perch !== undefined && e.state !== 'dead') { move.y = e.perch; move.vx = move.vz = 0; e.spd = 0; ai.pace = 0; return; }

  // Bodies turn before they stroll. In a fight they also step sideways and backwards at will.
  const facing = walking && calm ? Math.max(0.1, Math.sin(move.yaw) * ai.wishX + Math.cos(move.yaw) * ai.wishZ) : 1;
  const wantPace = ai.wishPace * facing;
  const step = (wantPace > ai.pace ? (calm ? PACE_ACCEL : PACE_ACCEL_COMBAT) : PACE_DECEL) * DT;
  ai.pace += Math.max(-step, Math.min(step, wantPace - ai.pace));

  if (e.state === 'dead') { push.x = 0; push.z = 0; }
  // In a crowded land whoever stands about looks round for elbows only now and then; the last shove holds until the next look.
  else if ((zone.life || zone.vale || (zone.dungeon && zone.sleeps)) && calm && !walking && (zone.tick + e.id) % ELBOWS_EVERY_TICKS !== 0) { push.x = e.pushX; push.z = e.pushZ; }
  else { separation(zone, e); e.pushX = push.x; e.pushZ = push.z; }
  let vx = ai.wishX * ai.pace * full, vz = ai.wishZ * ai.pace * full;
  if (speed > 0) { vx += push.x * SEPARATION_SPEED; vz += push.z * SEPARATION_SPEED; }

  // Most enemies stand still most of the time: skip the whole simulation for them.
  if (vx === 0 && vz === 0 && move.vx === 0 && move.vz === 0 && move.grounded && move.dashT <= 0 && !zone.collision.turns?.(move.x, move.z) && !zone.collision.rides?.(move.x, move.z)) { e.spd = 0; return; }

  const x0 = move.x, z0 = move.z;
  cmd.mx = speed > 0 ? vx / speed : 0;
  cmd.mz = speed > 0 ? vz / speed : 0;
  cmd.yaw = move.yaw;
  for (let i = 0; i < COMMANDS_PER_TICK; i++) stepMovement(move, cmd, speed, terrain(zone, e), girth(zone, e));
  keepOutOfSpawn(zone, e);
  e.spd = Math.hypot(trueDx(x0, move.x), move.z - z0) / DT;
}

/** Hard guarantee behind the steering: nothing (push, dash) moves an enemy into the safe circle. */
function keepOutOfSpawn(zone: Zone, e: EnemyEntity): void {
  const m = e.move, k = nearbySafe(zone, m.x, m.z, 0);
  if (!k) return;
  const dx = m.x - k.x, dz = m.z - k.z;
  const d = Math.hypot(dx, dz);
  const ux = d > 1e-4 ? dx / d : 0, uz = d > 1e-4 ? dz / d : -1;
  const p = resolveCollisions(zone.collision, k.x + ux * (k.r + 1e-3), k.z + uz * (k.r + 1e-3), girth(zone, e));
  m.x = p.x;
  m.z = p.z;
  if (m.grounded) m.y = zone.collision.height(m.x, m.z);
}
