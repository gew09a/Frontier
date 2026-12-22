import { AIR_ACCEL, GRAVITY, GROUND_ACCEL, GROUND_DECEL, INPUT_DT, JUMP_SPEED, PLAYER_RADIUS } from './constants.ts';
import { resolveCollisions, type CollisionWorld } from './world.ts';

/**
 * The one movement simulation. The server runs it as truth; the client runs it for
 * prediction and replay. Any change here changes both sides at once — never fork it.
 *
 * Conventions: +y up, yaw 0 faces +z, yaw increases toward +x (dir = [sin yaw, cos yaw]).
 */
export interface MoveState {
  x: number; y: number; z: number;
  vx: number; vy: number; vz: number;
  yaw: number;
  grounded: boolean;
  /** Seconds of forced dash movement left (Disengage, knockback). Input is ignored meanwhile. */
  dashT: number; dashVx: number; dashVz: number;
}

/** One 1/60 s command. mx/mz are a WORLD-space direction, already rotated by the camera. */
export interface MoveCommand {
  seq: number;
  mx: number; mz: number;
  yaw: number;
  jump: boolean;
}

export function createMoveState(x: number, z: number, yaw: number, world: CollisionWorld): MoveState {
  return { x, y: world.height(x, z), z, vx: 0, vy: 0, vz: 0, yaw, grounded: true, dashT: 0, dashVx: 0, dashVz: 0 };
}

export function copyMoveState(from: MoveState, to: MoveState): MoveState {
  return Object.assign(to, from);
}

/** What a dash may leave behind at most, m/s: whoever blinks arrives, and does not skid on. */
const DASH_CARRY_MAX = 8;
/** Collisions are looked at least this often along the way, so nothing is fast enough to pass through a palisade. */
const DASH_STEP_M = 0.45;

/** Ground that falls away faster than this many times the steepest climb is a drop: whoever runs over the edge falls. */
const DROP = 1.6;
const slope = { x: 0, z: 0 };
/** Which way is up, and how steeply: rise over run along x and z. One object, overwritten by every call. */
function slopeAt(world: CollisionWorld, x: number, z: number): { x: number; z: number } {
  const e = 0.35;
  slope.x = (world.height(x + e, z) - world.height(x - e, z)) / (2 * e); slope.z = (world.height(x, z + e) - world.height(x, z - e)) / (2 * e);
  return slope;
}
/** Would going there mean walking up a cliff? In the air one may pass over whatever is lower than one's feet. */
function tooSteep(s: MoveState, world: CollisionWorld, climb: number, x: number, z: number): boolean {
  const to = world.height(x, z);
  return to - world.height(s.x, s.z) > climb * Math.hypot(x - s.x, z - s.z) + 1e-4 && (s.grounded || to > s.y);
}
/** One small step that respects cliffs: straight on, or else along the foot of the cliff, or else not at all. */
function step(s: MoveState, dx: number, dz: number, world: CollisionWorld, climb: number, radius: number): void {
  let p = resolveCollisions(world, s.x + dx, s.z + dz, radius), x = p.x, z = p.z;
  if (tooSteep(s, world, climb, x, z)) {
    const g = slopeAt(world, s.x + dx, s.z + dz), up = (dx * g.x + dz * g.z) / (g.x * g.x + g.z * g.z + 1e-9);
    if (up <= 0) return;
    p = resolveCollisions(world, s.x + dx - g.x * up, s.z + dz - g.z * up, radius); x = p.x; z = p.z;
    if (tooSteep(s, world, climb, x, z)) return;
  }
  s.x = x; s.z = z;
}

/** Mutates `s` by exactly one INPUT_DT. `speed` is the current max speed after snares (0 = rooted/dead/stunned). */
export function stepMovement(s: MoveState, cmd: MoveCommand, speed: number, world: CollisionWorld, radius = PLAYER_RADIUS): void {
  const dt = INPUT_DT;
  s.yaw = cmd.yaw;

  if (s.dashT > 0) {
    s.vx = s.dashVx;
    s.vz = s.dashVz;
    s.dashT = Math.max(0, s.dashT - dt);
    // Leave the dash with a little carry instead of a dead stop.
    if (s.dashT === 0) { const k = Math.min(0.25, DASH_CARRY_MAX / (Math.hypot(s.vx, s.vz) || 1)); s.vx *= k; s.vz *= k; }
  } else {
    let mx = cmd.mx, mz = cmd.mz;
    const m = Math.hypot(mx, mz);
    if (m > 1) { mx /= m; mz /= m; }
    const tx = mx * speed, tz = mz * speed;
    const accel = !s.grounded ? AIR_ACCEL : m > 0.01 ? GROUND_ACCEL : GROUND_DECEL;
    const dvx = tx - s.vx, dvz = tz - s.vz;
    const dv = Math.hypot(dvx, dvz);
    const max = accel * dt;
    if (dv <= max) { s.vx = tx; s.vz = tz; }
    else { s.vx += (dvx / dv) * max; s.vz += (dvz / dv) * max; }
    if (cmd.jump && s.grounded && speed > 0 && sureFooted(s, world)) { s.vy = JUMP_SPEED; s.grounded = false; }
  }

  const hops = Math.max(1, Math.ceil((Math.hypot(s.vx, s.vz) * dt) / DASH_STEP_M)), { climb } = world, wasX = s.x, wasZ = s.z;
  for (let i = 0; i < hops; i++) {
    if (climb !== undefined) { step(s, (s.vx * dt) / hops, (s.vz * dt) / hops, world, climb, radius); continue; }
    const p = resolveCollisions(world, s.x + (s.vx * dt) / hops, s.z + (s.vz * dt) / hops, radius);
    s.x = p.x;
    s.z = p.z;
  }

  const ground = world.height(s.x, s.z);
  if (climb !== undefined && s.grounded && s.y - ground > climb * DROP * Math.hypot(s.x - wasX, s.z - wasZ) + 0.02) { s.grounded = false; s.vy = 0; }
  if (s.grounded) {
    s.y = ground;
    s.vy = 0;
  } else {
    s.vy -= GRAVITY * dt;
    s.y += s.vy * dt;
    if (s.y <= ground) { s.y = ground; s.vy = 0; s.grounded = true; }
  }
}

/** Nobody jumps up a cliff hop by hop: the ground has to hold one's feet first. */
function sureFooted(s: MoveState, world: CollisionWorld): boolean {
  if (world.climb === undefined) return true;
  const g = slopeAt(world, s.x, s.z);
  return Math.hypot(g.x, g.z) <= world.climb * 1.1;
}

/** Where a command is headed: the way it walks, or the way it looks. Both sides work it out from the same numbers. */
export const headingOf = (cmd: { mx: number; mz: number; yaw: number }): number => (Math.abs(cmd.mx) + Math.abs(cmd.mz) > 0.01 ? Math.atan2(cmd.mx, cmd.mz) : cmd.yaw);

/** Start a dash covering `distance` metres over `seconds` in world direction (dx, dz). */
export function startDash(s: MoveState, dx: number, dz: number, distance: number, seconds: number, hop = 0): void {
  const m = Math.hypot(dx, dz) || 1;
  // Whole steps at full speed and one that hands over, and the clock runs out in the middle of that one:
  // rounded on its way over the wire it must not come to a step more or less, which for a blink is over a metre.
  const steps = Math.max(1, Math.round(seconds / INPUT_DT)), v = distance / (steps * INPUT_DT);
  s.dashVx = (dx / m) * v;
  s.dashVz = (dz / m) * v;
  s.dashT = (steps + 0.5) * INPUT_DT;
  if (hop > 0) { s.vy = hop; s.grounded = false; }
}
