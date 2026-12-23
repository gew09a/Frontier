import type { Pose } from '../channels.ts';
import type { GaitState } from '../locomotion.ts';

export interface Ground { speed: number; moveAngle: number; grounded: boolean; vy: number; yaw: number; /** On its wings, wherever the ground is. */ flying?: boolean }

/**
 * What differs between two legs, four and eight. The animator owns time: clips, casts, blending,
 * death. A motor owns the body plan: how it breathes, walks, falls and reels, and which bones a
 * pose ends up on. Every method adds to the pose; none of them keeps a clock of its own.
 */
export interface Motor {
  readonly gait: GaitState;
  /** Breathing and looking about. `r` is how ready for a fight it is, 0..1. */
  breathe(p: Pose, time: number, r: number): void;
  /** Feet follow the ground. `speed` in rig units (already divided by the scale). */
  walk(p: Pose, dt: number, speed: number, g: Ground): void;
  /** Off the ground: `up` runs from 0 falling to 1 rising. */
  air(p: Pose, weight: number, up: number): void;
  /** A blow: `e` strength, `back` +1 thrown backward … -1 forward, `side` which way it twists. */
  flinch(p: Pose, e: number, back: number, side: number): void;
  stun(p: Pose, weight: number, time: number): void;
  /** Landing and take-off spring, already scaled to the body. */
  spring(p: Pose, x: number): void;
  /** Called instead of `walk` once it is dead: things that hang from it still have to fall. */
  lie?(p: Pose, dt: number): void;
  solve(p: Pose): void;
}
