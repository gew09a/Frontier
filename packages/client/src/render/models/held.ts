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
/** The string goes with the hand that draws it, as far as it goes: `pull`, seen from the hand that holds the bow. `on`: it has got hold of it. Answers how far it is drawn, 0..1. */
export function draw(inst: SkeletonInstance, rig: Rig, string: number, bow: number, hand: number, pull: readonly number[], on: boolean, was: number, dt: number): number {
  let k = Math.max(0, was - dt * 14);
  if (on) {
    standing(inst, rig, bow, place, turn); standing(inst, rig, hand, at, to); at.sub(place).applyQuaternion(turn.invert());
    const l2 = pull[0]! ** 2 + pull[1]! ** 2 + pull[2]! ** 2; k = Math.max(0, Math.min(1.25, (at.x * pull[0]! + at.y * pull[1]! + at.z * pull[2]!) / l2 - NOCK));
  }
  inst.bones[string]!.position.copy(step.set(pull[0]!, pull[1]!, pull[2]!).multiplyScalar(k));
  return k;
}
/** The string stands so far off from the grip as it is, in shares of its way: nobody has to draw it that far. */
const NOCK = 0.4;
