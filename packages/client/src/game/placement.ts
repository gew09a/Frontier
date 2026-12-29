import { onSheet, DIVING, FLYING, FLYING_MOUNT, ON_FOOT, SWIMMING, SWIM_DEPTH, TICK_MS, isSteed, type ZoneDef } from '@frontier/shared';
import type { InterpolatedPose } from '../net/Interpolation.ts';
import type { LocalPlayer } from './LocalPlayer.ts';
import { lagOf, type GameEntity, type GameState } from './State.ts';

const SPEED_SMOOTH_S = 0.045;
const pose: InterpolatedPose = { x: 0, z: 0, h: 0, alt: NaN, yaw: 0, vx: 0, vz: 0, vh: 0 };

function placeSelf(e: GameEntity, local: LocalPlayer): void {
  const p = local.pose;
  e.x = p.x; e.y = p.y; e.z = p.z; e.sheet = p.sheet;
  e.yaw = local.visualYaw;
  e.vx = p.vx; e.vz = p.vz; e.vy = p.vy;
  e.speed = p.speed;
  e.grounded = p.grounded;
  e.mode = local.mode;
  // Wings are there with the key press, not a round trip later. A horse one has to climb first, and the server says when.
  const { mount } = e.meta; e.mount = e.mode === FLYING ? (typeof mount === 'string' && !isSteed(mount) ? mount : FLYING_MOUNT) : typeof mount === 'string' && isSteed(mount) ? mount : null;
}

/** Somebody who comes nearer is caught up with, and somebody who goes further away falls behind, at a pace nobody sees: he walks a seventh faster or slower for a second. */
const LAG_RATE = 0.15;
function settleLag(e: GameEntity, dt: number): void {
  const want = lagOf(e.beat);
  if (e.lag !== want) e.lag += Math.max(-dt * 1000 * LAG_RATE, Math.min(dt * 1000 * LAG_RATE, want - e.lag));
}

/** So far below where a swimmer floats somebody has gone under. */
const UNDER_M = 0.12;
/** Whoever stands still near me is asked after the ground under him every so many pictures: a town that grows may have paved it meanwhile. */
const ASKED_EVERY = 12;
let picture = 0;
function placeRemote(e: GameEntity, dt: number, renderTime: number, latestSnap: number, latestTick: number, zone: ZoneDef): void {
  settleLag(e, dt);
  // One of many: whoever was not mentioned on his own step, and not merely in one of the others, stands still (shared poses.ts).
  if (!e.isAfar && e.beat > TICK_MS) latestSnap -= ((latestTick + e.id) % (e.beat / TICK_MS)) * TICK_MS;
  e.track.sample(renderTime - e.lag, latestSnap, pose);
  const free = pose.alt === pose.alt, water = free && zone.under ? zone.under.water(pose.x, pose.z) : null, down = water !== null && pose.alt < water.level - SWIM_DEPTH - UNDER_M;
  // Most of a crowd stands still, and the ground under them is where it was.
  const below = (e.isAfar || (picture + e.id) % ASKED_EVERY !== 0) && !free && pose.h === 0 && e.grounded && e.placed && pose.x === e.x && pose.z === e.z ? e.y : down ? zone.under!.height(pose.x, pose.z) : zone.height(onSheet(pose.x, e.sheet), pose.z);
  e.placed = true;
  e.x = pose.x; e.z = pose.z; e.yaw = pose.yaw;
  // What flies or swims is not carried by the ground, and must not be drawn bobbing over every hollow in it.
  e.y = free ? Math.max(pose.alt, below) : below + pose.h;
  e.mount = typeof e.meta.mount === 'string' ? e.meta.mount : null;
  e.mode = !free ? ON_FOOT : e.mount && !isSteed(e.mount) ? FLYING : down ? DIVING : SWIMMING;
  e.grounded = free ? e.mode !== FLYING || e.y - below < 0.1 : pose.h < 0.03;
  e.vy = pose.vh;
  const k = 1 - 0.5 ** (dt / SPEED_SMOOTH_S);
  e.vx += (pose.vx - e.vx) * k;
  e.vz += (pose.vz - e.vz) * k;
  e.speed = Math.hypot(e.vx, e.vz);
  if (e.speed < 0.01) e.speed = e.vx = e.vz = 0;
}

/** Put every entity where the player should see it this frame: me predicted, the others interpolated. */
export function placeEntities(state: GameState, local: LocalPlayer, dt: number, renderTime: number, latestSnap: number, latestTick: number): void {
  const zone = state.zoneDef;
  if (!zone) return;
  picture++;
  for (const e of state.entities.values()) {
    if (e.isSelf) placeSelf(e, local); else placeRemote(e, dt, renderTime, latestSnap, latestTick, zone);
  }
  for (const e of state.afar.values()) placeRemote(e, dt, renderTime, state.afarAt, latestTick, zone);
}
