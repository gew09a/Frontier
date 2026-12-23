import { legTop, type BeastLeg } from './plans.ts';
import { B, type AddBone, type PutBone, type RigSpec } from './rig.ts';

/** Body plans and drives of the bestiary beyond the vale. Same promise as plans.ts: whoever asks for a head or a hand gets one. */

export type MorePlan =
  /** No bones to speak of: hips, spine, chest and head are layers of one mass, the arms what it puts out when it wants something. */
  { k: 'blob' }
  | RiderPlan | SerpentPlan;

/** Four legs and two arms. Read as a beast from the withers down (the same fields), as a person above: `neck` is where the torso stands up, and arms and shoulders come from the RigSpec around it. Front legs are the bones `fp*`, `fa*`, `fb*`, `fc*`, `toeF*`. */
export interface RiderPlan { k: 'rider'; hips: readonly [number, number]; spine: readonly [number, number]; neck: readonly [number, number]; head: readonly [number, number]; hind: BeastLeg; fore: BeastLeg }
/** A snake. `base` is where the raised part leaves the ground, `spine`, `chest`, `head` its joints; behind it `n` segments of `len`, winding `amp` to each side over `wave` metres. `lie` is how high the middle of the body is off the ground at a share of its length. */
export interface SerpentPlan { k: 'serpent'; base: readonly [number, number]; spine: readonly [number, number]; chest: readonly [number, number]; head: readonly [number, number]; n: number; len: number; amp: number; wave: number; lie: (u: number) => number; /** Radius of the ring it lies in while it stands its ground. */ loop: number }

export type MoreDrive =
  /** A link of a tail that can strike: bends about x from `rest` to `strike` with the `draw` channel, hangs at `dead` afterwards. */
  | { k: 'curl'; rest: number; strike: number; dead?: number; sway?: number }
  /** A link of a tail that lies along the ground: swings from side to side, each link `lag` later than the last, wider while walking, and all at once with the `draw` channel. */
  | { k: 'whip'; amount: number; rate: number; lag: number }
  /** Turns about its own upright axis for ever: whirls, eddies. Faster while casting, runs down with its owner. */
  | { k: 'spin'; rate: number; tilt?: number; bob?: number }
  /** Circles its parent at the distance it has in the rest pose. Falls straight to the ground when nobody holds it up any more; for that it has to hang on `root`. */
  | { k: 'orbit'; rate: number; bob: number; tumble?: number }
  /** Swells and shrinks: throats, hearts, jellies. */
  | { k: 'pulse'; amount: number; rate: number; /** Beats like a heart instead of breathing. */ beat?: boolean }
  /** Lightning: there for a moment, gone for longer. More of it while casting. */
  | { k: 'flicker'; rate: number; duty: number }
  /** One of several jaws round a mouth: folds outward, away from the middle, with the `jaw` channel. */
  | { k: 'petal'; yaw: number; wide: number }
  /** Shot out along z by the `draw` channel: tongues. Drawn one unit long. */
  | { k: 'stretch'; len: number };

/** Lays out the bones of a plan that is not in plans.ts. False: the plan stands on a person's joints. */
export function layMore(s: RigSpec, p: MorePlan, at: PutBone, more: AddBone): boolean {
  switch (p.k) {
    case 'blob': return false;
    case 'rider': layRider(s, p, at, more); return true;
    case 'serpent': laySerpent(p, at, more); return true;
  }
}

function layRider(s: RigSpec, p: RiderPlan, at: PutBone, more: AddBone): void {
  const { hind, fore } = p, sz = p.neck[1] + (s.shoulderZ ?? 0);
  at(-1, 0, 0, 0); at(-1, 0, 0, 0); at(B.root, 0, ...p.hips); at(B.hips, 0, ...p.spine); at(B.spine, 0, ...p.neck); at(B.chest, 0, ...p.head);
  for (const d of [-1, 1]) { const x = d * s.shoulderX, pad = d < 0 ? B.padR : B.padL; at(B.chest, x, s.shoulderY, sz); at(pad, x, s.shoulderY, sz); at(pad + 1, x, s.shoulderY - s.upperArm, sz); at(pad + 2, x, s.shoulderY - s.upperArm - s.foreArm, sz); }
  for (const d of [-1, 1]) { const x = d * hind.x, y = legTop(hind), leg = d < 0 ? B.legR : B.legL; at(B.hips, x, y, hind.z); at(leg, x, y - hind.a, hind.z); at(leg + 1, x, y - hind.a - hind.b, hind.z); }
  for (const d of [-1, 1]) at(d < 0 ? B.handR : B.handL, d * s.shoulderX, s.shoulderY - s.upperArm - s.foreArm, sz);
  for (const [d, n] of [[-1, 'R'], [1, 'L']] as const) {
    const x = d * fore.x, y = legTop(fore), pad = more(`fp${n}`, B.spine, x, y, fore.z), a = more(`fa${n}`, pad, x, y, fore.z), b = more(`fb${n}`, a, x, y - fore.a, fore.z), c = more(`fc${n}`, b, x, y - fore.a - fore.b, fore.z);
    more(`toeF${n}`, c, x, fore.ball, fore.z);
  }
  more('toeR', B.footR, -hind.x, hind.ball, hind.z); more('toeL', B.footL, hind.x, hind.ball, hind.z);
}

function laySerpent(p: SerpentPlan, at: PutBone, more: AddBone): void {
  at(-1, 0, 0, 0); at(-1, 0, 0, 0); at(B.root, 0, ...p.base); at(B.hips, 0, ...p.spine); at(B.spine, 0, ...p.chest); at(B.chest, 0, ...p.head);
  // Hands nobody has are the sides of the hood; feet are where the body meets the ground.
  for (let i: number = B.padR; i <= B.handL; i++) at(B.chest, 0, ...p.chest);
  for (let i: number = B.legR; i <= B.footL; i++) at(B.hips, 0, p.lie(0), p.base[1]);
  at(B.head, 0, ...p.head); at(B.head, 0, ...p.head);
  for (let i = 0; i < p.n; i++) more(`s${i}`, B.root, 0, p.lie((i + 1) / p.n), p.base[1] - (i + 1) * p.len);
}
