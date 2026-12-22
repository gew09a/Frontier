import type { AddBone, PutBone, RigSpec } from './rig.ts';

/** Body plans and drives of the bestiary beyond the vale. Same promise as plans.ts: whoever asks for a head or a hand gets one. */

export type MorePlan =
  /** No bones to speak of: hips, spine, chest and head are layers of one mass, the arms what it puts out when it wants something. */
  { k: 'blob' };

export type MoreDrive =
  /** A link of a tail that can strike: bends about x from `rest` to `strike` with the `draw` channel, hangs at `dead` afterwards. */
  | { k: 'curl'; rest: number; strike: number; dead?: number; sway?: number }
  /** Turns about its own upright axis for ever: whirls, eddies. Faster while casting, runs down with its owner. */
  | { k: 'spin'; rate: number; tilt?: number; bob?: number }
  /** Circles its parent at the distance it has in the rest pose. Falls to the ground when nobody holds it up any more. */
  | { k: 'orbit'; rate: number; bob: number; tumble?: number }
  /** Swells and shrinks: throats, hearts, jellies. */
  | { k: 'pulse'; amount: number; rate: number; /** Beats like a heart instead of breathing. */ beat?: boolean }
  /** Lightning: there for a moment, gone for longer. More of it while casting. */
  | { k: 'flicker'; rate: number; duty: number }
  /** Shot out along z by the `draw` channel: tongues. Drawn one unit long. */
  | { k: 'stretch'; len: number };

/** Lays out the bones of a plan that is not in plans.ts. False: the plan stands on a person's joints. */
export function layMore(_s: RigSpec, p: MorePlan, _at: PutBone, _more: AddBone): boolean {
  switch (p.k) { case 'blob': return false; }
}
