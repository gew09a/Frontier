import { B, type AddBone } from '../rig.ts';
import type { BeastPlan } from '../plans.ts';

/**
 * What a flyer has on top of a beast's plan: a neck of several links between the ribs and the head,
 * a tail of many, and a pair of wings on the ribs. The base bones stay where every other part of the
 * code looks for them: `chest` is the root of the neck, `head` its end.
 *
 *   n1 … nk        links of the neck after `chest`
 *   t0 … tm        links of the tail, from the pelvis back
 *   w0* w1* w2*    upper arm, forearm, hand of a wing; * is R or L
 *   f0* f0b* …     fingers and their outer joints: spars of a skin wing, sheaves of quills on a feathered one
 *   pw*            the thumb claws of a wing that is walked on: flat on the ground, or along the leading edge
 *   s0* s1*        along the forearm, for the shorter quills (feathered wings only)
 *
 * The rest pose is a wing spread flat and level, because that is where its skin must be smooth.
 */
export type Flat = readonly [x: number, z: number];
export interface WingPlan {
  /** Shoulder of the left wing, model space. */
  at: readonly [number, number, number];
  /** Spread, seen from above: shoulder to elbow, elbow to wrist, wrist to the tip of every finger. First finger in front. */
  elbow: Flat; wrist: Flat; fingers: readonly Flat[];
  /** Where on a finger its outer joint sits. */
  knee: number;
  feathered?: boolean;
  /** Folded, it stands on its wrists: the forelegs of the plan say where, and nothing else is drawn of them. */
  walks?: boolean;
}
export interface FlyerPlan {
  /** Joints as [y, z], from behind the first (which is `neck` of the beast) to the last before the head. */
  neck: readonly (readonly [number, number])[];
  /** Joints as [y, z] from the pelvis to the tip; the last entry is the tip itself and gets no bone. */
  tail: readonly (readonly [number, number])[];
  wing: WingPlan;
}

export const SIDES = [[-1, 'R'], [1, 'L']] as const;

export function layFlyer(p: BeastPlan, f: FlyerPlan, more: AddBone, reparent: (bone: number, parent: number) => void): void {
  let last: number = B.chest;
  f.neck.forEach(([y, z], i) => { last = more(`n${i + 1}`, last, 0, y, z); });
  reparent(B.head, last);
  last = B.hips;
  f.tail.slice(0, -1).forEach(([y, z], i) => { last = more(`t${i}`, last, 0, y, z); });
  const { wing: w } = f, [x, y, z] = w.at;
  for (const [d, n] of SIDES) {
    const ex = x + w.elbow[0], ez = z + w.elbow[1], hx = ex + w.wrist[0], hz = ez + w.wrist[1];
    const a = more(`w0${n}`, B.spine, d * x, y, z), b = more(`w1${n}`, a, d * ex, y, ez), h = more(`w2${n}`, b, d * hx, y, hz);
    w.fingers.forEach(([fx, fz], i) => { const q = more(`f${i}${n}`, h, d * hx, y, hz); more(`f${i}b${n}`, q, d * (hx + fx * w.knee), y, hz + fz * w.knee); });
    if (w.walks) more(`pw${n}`, b, d * hx, y, hz);
    if (w.feathered) { more(`s0${n}`, b, d * ex, y, ez); more(`s1${n}`, b, d * (ex + hx) / 2, y, (ez + hz) / 2); }
  }
}
