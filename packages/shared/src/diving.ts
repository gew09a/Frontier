import { joined, onTier, trueDx } from './caves/under.ts';
import { INPUT_DT } from './constants.ts';
import { DIVING, ON_FOOT, PUSH, PUSH_MAX, SKIN, SWIMMING, SWIM_DEPTH, SWIM_PACE, type MoveCommand, type MoveMode, type MoveState } from './movement.ts';
import { resolveCollisions, type Beneath, type CollisionWorld } from './world.ts';

/**
 * Under water, the part of `stepMovement` for whoever has gone down. The same code on both sides, like everything else that
 * moves. A command says where to (mx, my, mz), up and down included, as on the flying mount. Nobody weighs anything down
 * here: whoever lets go of everything stays where he is, only just below the surface the water lifts him the rest of the way.
 *
 * `grounded` stays true: the water carries one, so one can cast, aim and stand still in it as on the ground.
 */
/** From the surface one goes under only when more than this share of the wish points down: X, or a look well below the horizon and on. */
export const GO_UNDER = 0.5;
/**
 * Breath, as data: `seconds` of it, `back` seconds won for each one with the head in the air; once it is gone a blow of `share` of all
 * health every `hurtMs`, which leaves time to come up from anywhere, but not to go on looking.
 */
export const BREATH = { seconds: 60, back: 15, hurtMs: 2000, share: 0.08, /** The head is under when the feet hang this much lower than a swimmer's. */ head: 0.3 } as const;
/** What the wire says about it: so many seconds were left at a moment, and so many more (or fewer) a second since. Null: all of it, and nobody asks. */
export interface Air { readonly left: number; readonly at: number; readonly rate: number; readonly max: number }
export const airLeft = (a: Air, now: number): number => Math.max(0, Math.min(a.max, a.left + (a.rate * (now - a.at)) / 1000));

/** So much water there has to be below somebody who swims, or there is nothing to dive into. */
const ROOM = 0.35;
/** Any wish downwards keeps one under. */
const DOWN = 0.02;
/** Share of the way to the wanted speed per command: a fifth of a second to get going, a little weight to it. */
const EASE = 1 - Math.exp(-INPUT_DT / 0.2);
/** Less than this below the surface it lifts whoever does nothing, this fast, m/s. */
const LIFT_FROM = 0.7, LIFT = 0.8;
/** Boards over one's head: so much lower than at the open surface one stays beneath them. */
const BOARDS = 0.6;
/** Water that has dropped away further than this from under somebody (a fall) lets him fall. */
const FALLS_AWAY = 0.5;
/** Rise over run one glides up along, where the world does not say. */
const CLIMB = 3;
const HOP_M = 0.45;

const LEAP = 1.5;
/** Two bodies, wherever they are. */
export interface Placed { readonly x: number; readonly y: number; readonly z: number; readonly mode?: MoveMode }
/** From one middle to the other: as the map has it, over hill and dale; but straight through the water as soon as one of the two is down there. */
export function apart(a: Placed, b: Placed): number {
  // On both sides of the mouth of a cave: as far as it truly is. With rock between them: no distance at all.
  if (!joined(a.x, a.z, b.x, b.z)) return Infinity;
  const dx = trueDx(a.x, b.x), dz = b.z - a.z;
  // Up on a gallery, or down in the court: what is over a jump's height between them counts. On one and the same floor the ground lies as it lies.
  if (onTier(a.x) || onTier(b.x)) return Math.hypot(dx, Math.max(0, Math.abs(b.y - a.y) - LEAP), dz);
  if (a.mode !== DIVING && b.mode !== DIVING) return Math.hypot(dx, dz);
  return Math.hypot(dx, b.y - a.y, dz);
}

/** Where height counts a blow reaches so far up and down: a stair, a kerb, somebody in the air, and nobody on the gallery over it. */
export const LEVEL_M = 3;
/** What reaches no further than this is a blow, and no shot. */
export const CLOSE_M = 6;
/** Whether something of that range gets there as far as height goes. `counts`: is this a place where floors lie one over the other. */
export const levelWith = (counts: boolean, range: number, ay: number, by: number): boolean => !counts || range > CLOSE_M || Math.abs(ay - by) <= LEVEL_M;

const beneath = (world: CollisionWorld): Beneath => world.under ?? (world as Beneath);
/** Set by `ceiling`: there are boards overhead, and no way up. */
let covered = false;
/** How high feet get in this water at this place. */
function ceiling(world: CollisionWorld, x: number, z: number, level: number): number {
  covered = world.under !== undefined && world.water!(x, z) === null;
  return level - SWIM_DEPTH - (covered ? BOARDS : 0);
}

/** From swimming to diving, if that is what is asked for and there is room. */
export function goesUnder(s: MoveState, cmd: MoveCommand, speed: number, world: CollisionWorld): boolean {
  if (s.mode !== SWIMMING || !(cmd.my !== undefined && cmd.my <= -GO_UNDER) || speed <= 0 || s.dashT > 0 || !world.water) return false;
  const u = beneath(world), w = u.water(s.x, s.z);
  if (w === null || w.kind === 'lava' || w.level - SWIM_DEPTH - u.height(s.x, s.z) < ROOM) return false;
  s.mode = DIVING; s.grounded = true;
  return true;
}

/** Too steep to glide up, or no room between the bed and the boards. */
function shut(s: MoveState, world: CollisionWorld, u: Beneath, x: number, z: number): boolean {
  const bed = u.height(x, z);
  if (bed > s.y + Math.min(world.climb ?? CLIMB, CLIMB) * Math.hypot(x - s.x, z - s.z) + 1e-4) return true;
  const w = u.water(x, z);
  if (w === null) return false;
  const top = ceiling(world, x, z, w.level);
  return covered && bed > top;
}
/** One small step through the water: over whatever ends below one's feet, and along the foot of a wall. */
function glide(s: MoveState, dx: number, dz: number, world: CollisionWorld, u: Beneath, radius: number): void {
  let p = resolveCollisions(world, s.x + dx, s.z + dz, radius, s.y), x = p.x, z = p.z;
  if (shut(s, world, u, x, z)) {
    const e = 0.35, px = s.x + dx, pz = s.z + dz, gx = (u.height(px + e, pz) - u.height(px - e, pz)) / (2 * e), gz = (u.height(px, pz + e) - u.height(px, pz - e)) / (2 * e), up = (dx * gx + dz * gz) / (gx * gx + gz * gz + 1e-9);
    if (up <= 0) return;
    p = resolveCollisions(world, px - gx * up, pz - gz * up, radius, s.y); x = p.x; z = p.z;
    if (shut(s, world, u, x, z)) return;
  }
  s.x = x; s.z = z;
}

/** Mutates `s` by exactly one INPUT_DT. False: there is no water here any more, and nothing has been done but to say so. */
export function stepDive(s: MoveState, cmd: MoveCommand, speed: number, world: CollisionWorld, radius: number): boolean {
  const dt = INPUT_DT, u = beneath(world), at = world.water ? u.water(s.x, s.z) : null;
  if (at === null || at.kind === 'lava' || s.y > at.level - SWIM_DEPTH + FALLS_AWAY) { s.mode = ON_FOOT; s.grounded = false; return false; }
  const { level, flowX, flowZ } = at, flow = Math.hypot(flowX, flowZ), push = flow * PUSH > PUSH_MAX ? PUSH_MAX / flow : PUSH;
  let mx = cmd.mx, my = cmd.my ?? 0, mz = cmd.mz;
  const m = Math.sqrt(mx * mx + my * my + mz * mz);
  if (m > 1) { mx /= m; my /= m; mz /= m; }

  if (s.dashT > 0) {
    s.vx = s.dashVx; s.vz = s.dashVz;
    s.dashT = Math.max(0, s.dashT - dt);
    // Water stops whoever comes through it faster than he swims.
    if (s.dashT === 0) { s.vx *= 0.2; s.vy *= 0.2; s.vz *= 0.2; }
  } else {
    const pace = speed * SWIM_PACE, lift = m < 0.05 && level - SWIM_DEPTH - s.y < LIFT_FROM ? LIFT : 0;
    s.vx += (mx * pace - s.vx) * EASE; s.vy += (my * pace + lift - s.vy) * EASE; s.vz += (mz * pace - s.vz) * EASE;
    if (m < 0.01 && lift === 0 && Math.abs(s.vx) + Math.abs(s.vy) + Math.abs(s.vz) < 0.03) s.vx = s.vy = s.vz = 0;
  }

  const dx = s.vx * dt + flowX * push * dt, dz = s.vz * dt + flowZ * push * dt, hops = Math.max(1, Math.ceil(Math.hypot(dx, dz) / HOP_M));
  if (dx !== 0 || dz !== 0) for (let i = 0; i < hops; i++) glide(s, dx / hops, dz / hops, world, u, radius);
  s.y += s.vy * dt;

  const bed = u.height(s.x, s.z), here = u.water(s.x, s.z);
  if (s.y < bed) { s.y = bed; s.vy = Math.max(0, s.vy); }
  s.grounded = true;
  // Out onto dry land under water: it was a gentle shore.
  if (here === null) { s.mode = ON_FOOT; s.vy = 0; return true; }
  const top = ceiling(world, s.x, s.z, here.level);
  if (covered) { if (s.y > top) { s.y = Math.max(bed, top); s.vy = Math.min(0, s.vy); } return true; }
  if (s.y < top - SKIN) return true;
  if (bed >= top - SKIN) { s.y = bed; s.vy = 0; s.mode = ON_FOOT; return true; }
  s.y = Math.min(s.y, top);
  // Asked of the command and not of the speed: of that both sides have the very same number.
  if (my < -DOWN) s.vy = Math.min(0, s.vy); else { s.y = top; s.vy = 0; s.mode = SWIMMING; }
  return true;
}
