import type { FlyerPlan } from './wings/plan.ts';
import { B, type AddBone, type ExtraBone, type PutBone, type RigSpec } from './rig.ts';

/**
 * Body plans that are not a person. They fill the same base bones, so everything that asks for a
 * head, a chest or a hand still gets a sensible place, but the joints mean something else:
 *
 *  beast    hips = pelvis, spine = ribcage, chest = neck, head = head. Arms are the forelegs and
 *           hang from the ribcage; `toe*` bones are the paws.
 *  crawler  hips = the body the legs grow from, spine = abdomen, chest rides the body, head = head.
 *           Legs are `l0R0 … l3L2`, three links each.
 *
 * As everywhere, limbs hang straight down in the rest pose and are drawn from (0,0,0) to (0,-len,0).
 */

/** One leg, top to bottom: thigh, shank, and the raised heel or pastern. `ball` = height of the paw joint. */
export interface BeastLeg { x: number; z: number; a: number; b: number; c: number; ball: number; /** How far the lowest link leans back when standing (radians). */ lean: number;
  /** Knees and elbows point outward instead of ahead: 0 a horse, 1 a lizard. */ splay?: number;
  /** How much further out than the hip the paw stands. */ out?: number }
/** Joints as [y, z] in the rest pose, standing on straight legs. The stance lowers the body from there. */
export interface BeastPlan { k: 'beast'; hips: readonly [number, number]; spine: readonly [number, number]; neck: readonly [number, number]; head: readonly [number, number]; hind: BeastLeg; fore: BeastLeg; /** Wings, a long neck, a long tail: see wings/plan.ts. */ flyer?: FlyerPlan }

/** `yaw` = where it points, 0 ahead … PI behind; `reach` = how far out the foot stands. */
export interface CrawlerLeg { x: number; y: number; z: number; yaw: number; reach: number; a: number; b: number; c: number }
export interface CrawlerPlan { k: 'crawler'; body: readonly [number, number]; abdomen: readonly [number, number]; head: readonly [number, number]; legs: readonly CrawlerLeg[];
  /** Pincers: the arms, hung from the front of the body. `at` is where the wrist is held; `r*`/`l*` then move the claws and no longer the front feet. */
  claw?: { x: number; y: number; z: number; a: number; b: number; at: readonly [number, number, number] } }

export const legTop = (l: BeastLeg): number => l.a + l.b + l.c + l.ball;

export function layBeast(p: BeastPlan, at: PutBone, more: AddBone): void {
  const { hind, fore } = p;
  at(-1, 0, 0, 0); at(-1, 0, 0, 0);
  at(B.root, 0, ...p.hips); at(B.hips, 0, ...p.spine); at(B.spine, 0, ...p.neck); at(B.chest, 0, ...p.head);
  for (const d of [-1, 1]) {
    const x = d * fore.x, y = legTop(fore), pad = d < 0 ? B.padR : B.padL;
    at(B.spine, x, y, fore.z); at(pad, x, y, fore.z); at(pad + 1, x, y - fore.a, fore.z); at(pad + 2, x, y - fore.a - fore.b, fore.z);
  }
  for (const d of [-1, 1]) {
    const x = d * hind.x, y = legTop(hind), leg = d < 0 ? B.legR : B.legL;
    at(B.hips, x, y, hind.z); at(leg, x, y - hind.a, hind.z); at(leg + 1, x, y - hind.a - hind.b, hind.z);
  }
  at(B.head, 0, ...p.head); at(B.head, 0, ...p.head);
  more('toeFR', B.handR, -fore.x, fore.ball, fore.z); more('toeFL', B.handL, fore.x, fore.ball, fore.z);
  more('toeR', B.footR, -hind.x, hind.ball, hind.z); more('toeL', B.footL, hind.x, hind.ball, hind.z);
}

export function layCrawler(p: CrawlerPlan, at: PutBone, more: AddBone): void {
  const [y, z] = p.body;
  at(-1, 0, 0, 0); at(-1, 0, 0, 0);
  at(B.root, 0, y, z); at(B.hips, 0, ...p.abdomen); at(B.hips, 0, y, z); at(B.hips, 0, ...p.head);
  // Hands and feet nobody has: they stay with the body, so an effect that asks for one lands somewhere sane.
  const c = p.claw;
  for (let i: number = B.padR; i <= B.footL; i++) {
    const d = i < B.padL ? -1 : 1, j = (i - B.padR) % 4;
    if (!c || i >= B.legR) at(B.hips, 0, y, z);
    else at(j === 0 ? B.hips : i - 1, d * c.x, c.y - (j > 1 ? c.a : 0) - (j > 2 ? c.b : 0), c.z);
  }
  for (const d of [-1, 1]) if (c) at(d < 0 ? B.handR : B.handL, d * c.x, c.y - c.a - c.b, c.z); else at(B.head, 0, ...p.head);
  p.legs.forEach((l, j) => {
    for (const [d, n] of [[-1, 'R'], [1, 'L']] as const) {
      const a = more(`l${j}${n}0`, B.hips, d * l.x, l.y, l.z), b = more(`l${j}${n}1`, a, d * l.x, l.y - l.a, l.z);
      more(`l${j}${n}2`, b, d * l.x, l.y - l.a - l.b, l.z);
    }
  });
}

/** What the rest of the code wants to know about proportions, answered for bodies without arms or a waist. */
export function planSpec(plan: BeastPlan | CrawlerPlan, extras: readonly ExtraBone[]): RigSpec {
  const y = plan.k === 'beast' ? plan.neck[0] : plan.body[0], leg = plan.k === 'beast' ? plan.hind : plan.legs[0]!;
  return { plan, extras, hipY: plan.k === 'beast' ? plan.hips[0] : y, hipW: leg.x, thigh: leg.a, shin: leg.b, ankle: leg.c, toe: 0, heel: 0, spineY: y, chestY: y, neckY: y, shoulderX: leg.x, shoulderY: y, upperArm: leg.a, foreArm: leg.b };
}
