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

/** Mutates `s` by exactly one INPUT_DT. `speed` is the current max speed after snares (0 = rooted/dead/stunned). */
export function stepMovement(s: MoveState, cmd: MoveCommand, speed: number, world: CollisionWorld, radius = PLAYER_RADIUS): void {
  const dt = INPUT_DT;
  s.yaw = cmd.yaw;

  if (s.dashT > 0) {
    s.vx = s.dashVx;
    s.vz = s.dashVz;
    s.dashT = Math.max(0, s.dashT - dt);
    // Leave the dash with a little carry instead of a dead stop.
    if (s.dashT === 0) { s.vx *= 0.25; s.vz *= 0.25; }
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
    if (cmd.jump && s.grounded && speed > 0) { s.vy = JUMP_SPEED; s.grounded = false; }
  }

  const p = resolveCollisions(world, s.x + s.vx * dt, s.z + s.vz * dt, radius);
  s.x = p.x;
  s.z = p.z;

  const ground = world.height(s.x, s.z);
  if (s.grounded) {
    s.y = ground;
    s.vy = 0;
  } else {
    s.vy -= GRAVITY * dt;
    s.y += s.vy * dt;
    if (s.y <= ground) { s.y = ground; s.vy = 0; s.grounded = true; }
  }
}

/** Start a dash covering `distance` metres over `seconds` in world direction (dx, dz). */
export function startDash(s: MoveState, dx: number, dz: number, distance: number, seconds: number, hop = 0): void {
  const m = Math.hypot(dx, dz) || 1;
  const v = distance / seconds;
  s.dashVx = (dx / m) * v;
  s.dashVz = (dz / m) * v;
  s.dashT = seconds;
  if (hop > 0) { s.vy = hop; s.grounded = false; }
}
