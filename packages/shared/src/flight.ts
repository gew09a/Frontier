import { INPUT_DT, PLAYER_SPEED } from './constants.ts';
import { FLYING, ON_FOOT, type MoveCommand, type MoveState } from './movement.ts';
import { resolveCollisions, type CollisionWorld } from './world.ts';

/**
 * Flight, the part of `stepMovement` for whoever sits on something with wings. The same code on both
 * sides, like everything else that moves. A command says where to (mx, my, mz) and whether to hurry;
 * the mount gets there with a little weight, never through the ground or into the water, and comes
 * down softly by itself.
 */
/** The body everybody flies on so far. */
export const FLYING_MOUNT = 'mount_wyvern';
/** Metres per second at the usual walking pace; whatever makes a walker faster or slower does the same up here. */
export const FLY_SPEED = 30;
/** Times that, with Shift. */
export const FLY_FAST = 4;
const FLY_MAX = 480;
/** Nobody gets higher than this: the tallest peak and as much again. */
export const FLY_CEILING = 1400;
/** Kick off the ground at the start, m/s. */
const TAKE_OFF = 7;
/** Share of the way to the wanted speed per command: a third of a second to answer, twice that when hurrying. */
const EASE = 1 - Math.exp(-INPUT_DT / 0.3), EASE_FAST = 1 - Math.exp(-INPUT_DT / 0.6);
/** Above the ground, and above water, while on the way. */
const SKIM = 1.4, OVER_WATER = 1.1;
/** How far ahead it looks for hills, s. */
const AHEAD = 0.45;
/** Slower than this over the ground it may touch down, m/s. */
const TOUCH_DOWN = 2.5;
/** Nothing that grows reaches higher: above, there is nothing to bump into. */
const CLUTTER_M = 60;
/** Wings are folded in the woods: somewhat wider than a person. */
const BODY_RADIUS = 0.9;
const HOP_M = 0.45, MAX_HOPS = 18;

/** As low as it gets here. */
function lowest(world: CollisionWorld, x: number, z: number): number {
  const ground = world.height(x, z), w = world.water ? world.water(x, z) : null;
  wet = w !== null && w.level + OVER_WATER > ground;
  return wet ? w!.level + OVER_WATER : ground;
}
let wet = false;

export function startFlight(s: MoveState): void {
  if (s.mode === FLYING) return;
  s.mode = FLYING;
  s.vy = Math.max(s.vy, TAKE_OFF);
  s.dashT = 0;
  s.grounded = s.on = false;
}

/** Off its back, wherever that is. Falling harms nobody. */
export function endFlight(s: MoveState, world: CollisionWorld): void {
  if (s.mode !== FLYING) return;
  s.mode = ON_FOOT;
  s.grounded = !(s.y > world.height(s.x, s.z) + 0.02);
  // What is left of the ride: enough to feel it, too little to land in the next valley.
  const v = Math.hypot(s.vx, s.vz), k = v > 8 ? 8 / v : 1;
  s.vx *= k; s.vz *= k;
  s.vy = Math.max(-8, Math.min(4, s.vy));
}

export function stepFlight(s: MoveState, cmd: MoveCommand, speed: number, world: CollisionWorld): void {
  const dt = INPUT_DT, top = Math.min(FLY_MAX, FLY_SPEED * (speed / PLAYER_SPEED) * (cmd.fast ? FLY_FAST : 1));
  let mx = cmd.mx, my = cmd.my ?? 0, mz = cmd.mz;
  const m = Math.sqrt(mx * mx + my * my + mz * mz);
  if (m > 1) { mx /= m; my /= m; mz /= m; }
  const ease = cmd.fast || Math.abs(s.vx) + Math.abs(s.vz) > FLY_SPEED * 1.5 ? EASE_FAST : EASE;
  s.vx += (mx * top - s.vx) * ease; s.vy += (my * top - s.vy) * ease; s.vz += (mz * top - s.vz) * ease;
  if (m < 0.01 && Math.abs(s.vx) + Math.abs(s.vy) + Math.abs(s.vz) < 0.06) s.vx = s.vy = s.vz = 0;

  const going = Math.sqrt(s.vx * s.vx + s.vz * s.vz), room = s.y - lowest(world, s.x, s.z);
  // Down as fast as one likes, but the last metres gently.
  if (s.vy < 0) s.vy = Math.max(s.vy, -(Math.max(0, room) * 2.4 + 0.5));
  if (going > TOUCH_DOWN) {
    const rise = Math.max(SKIM - room, lowest(world, s.x + s.vx * AHEAD, s.z + s.vz * AHEAD) + SKIM - s.y);
    if (rise > 0) s.vy = Math.max(s.vy, Math.min(rise / AHEAD, Math.max(top, going)));
  }

  const dx = s.vx * dt, dz = s.vz * dt;
  if (room > CLUTTER_M) {
    const b = world.bounds;
    s.x = Math.max(b.minX + BODY_RADIUS, Math.min(b.maxX - BODY_RADIUS, s.x + dx));
    s.z = Math.max(b.minZ + BODY_RADIUS, Math.min(b.maxZ - BODY_RADIUS, s.z + dz));
  } else {
    const hops = Math.min(MAX_HOPS, Math.max(1, Math.ceil(Math.sqrt(dx * dx + dz * dz) / HOP_M)));
    for (let i = 0; i < hops; i++) { const p = resolveCollisions(world, s.x + dx / hops, s.z + dz / hops, BODY_RADIUS, s.y); s.x = p.x; s.z = p.z; }
  }
  s.y = Math.min(FLY_CEILING, s.y + s.vy * dt);
  const under = lowest(world, s.x, s.z);
  if (s.y <= under) { s.y = under; s.vy = Math.max(0, s.vy); }
  s.grounded = !wet && going < TOUCH_DOWN && my < 0.05 && s.vy <= 0.01 && s.y - under < 0.05;
  if (s.grounded) { s.y = under; s.vy = 0; }
}
