import * as THREE from 'three';
import type { Rig, SkeletonInstance } from '../characters/rig.ts';

/** Where things are that hang in a hand and do not only do what the hand does: on the back while one swims, and the string of a bow. */
const place = new THREE.Vector3(), turn = new THREE.Quaternion(), at = new THREE.Vector3(), to = new THREE.Quaternion(), step = new THREE.Vector3();
/** Place and turn of a joint, in the space of the body, from how the joints stand now. */
function standing(inst: SkeletonInstance, rig: Rig, joint: number, p: THREE.Vector3, q: THREE.Quaternion): void {
  p.set(0, 0, 0); q.identity();
  for (let i = joint; i > 0; i = rig.parent[i]!) { const b = inst.bones[i]!; p.applyQuaternion(b.quaternion).add(b.position); q.premultiply(b.quaternion); }
}
/** What hangs at `grip` goes to `back`, `w` of the way, and still belongs to its hand. */
export function stow(inst: SkeletonInstance, rig: Rig, grip: number, back: number, w: number): void {
  const g = inst.bones[grip]!, up = rig.parent[grip]!; standing(inst, rig, up, place, turn); standing(inst, rig, back, at, to); turn.invert();
  at.sub(place).applyQuaternion(turn); to.premultiply(turn);
  g.position.lerp(at, w); g.quaternion.slerp(to, w);
}
/**
 * The middle of the string goes where the hand is that draws it. `pull`: which way that is, seen from the hand that holds the bow; `on`: it has got hold of it; `last`: where it was then.
 * `was`: what this has answered in the last picture: how much of the string's way it has gone, 0..1.
 */
export function draw(inst: SkeletonInstance, rig: Rig, string: number, bow: number, hand: number, pull: readonly number[], last: THREE.Vector3, on: boolean, was: number, dt: number): number {
  const k = on ? Math.min(1, was + dt * 9) : Math.max(0, was - dt * 16), s = inst.bones[string]!.position;
  if (on) {
    standing(inst, rig, bow, place, turn); standing(inst, rig, hand, at, to);
    last.copy(at.sub(place).applyQuaternion(turn.invert())).sub(step.set(pull[0]!, pull[1]!, pull[2]!).multiplyScalar(NOCK)).clampLength(0, FARTHEST_M);
  }
  s.copy(last).multiplyScalar(k);
  return k;
}
/** The string stands so far off from the grip as it is, in shares of its way; and nobody has longer arms than that. */
const NOCK = 0.4, FARTHEST_M = 0.62;
