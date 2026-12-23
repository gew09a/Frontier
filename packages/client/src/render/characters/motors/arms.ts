import * as THREE from 'three';
import { CH, type Pose } from '../channels.ts';
import { from, front, to, twoBone } from '../ik.ts';
import { B, type Joint, type RigSpec } from '../rig.ts';

/**
 * Two arms on whatever has a chest: the arm half of solve.ts, for bodies whose lower half is another
 * motor's business. Same grip frame, so every weapon clip works on them unchanged.
 */
const E = new THREE.Euler(0, 0, 0, 'YXZ'), qa = new THREE.Quaternion(), qb = new THREE.Quaternion(), qh = new THREE.Quaternion(), qHand = new THREE.Quaternion(), qInv = new THREE.Quaternion(), qGrip = new THREE.Quaternion(), tmp = new THREE.Vector3(), main = new THREE.Vector3();
const IDENT = new THREE.Quaternion(), FOLLOW = 0.25;

/** `chest` is the chest's orientation in root space. */
export function solveArms(s: RigSpec, bones: readonly Joint[], p: Pose, chest: THREE.Quaternion): void {
  E.setFromQuaternion(chest, 'YXZ');
  qGrip.setFromEuler(E.set(E.x * FOLLOW, E.y, E.z * FOLLOW, 'YXZ')).premultiply(qInv.copy(chest).invert());
  const shY = s.shoulderY - s.chestY, shZ = s.shoulderZ ?? 0;
  for (let side = -1; side <= 1; side += 2) {
    const o = side < 0 ? CH.rx : CH.lx, pad = side < 0 ? B.padR : B.padL;
    from.set(side * s.shoulderX, shY, shZ);
    to.set(p[o]!, p[o + 1]!, p[o + 2]!).applyQuaternion(qGrip);
    qh.setFromEuler(E.set(p[o + 4]!, p[o + 3]!, p[o + 5]!, 'YXZ')).premultiply(qGrip);
    if (side < 0) { qHand.copy(qh); main.copy(to); } else if (p[CH.two]! > 0.001) { const t = p[CH.two]!; tmp.set(0, 0, p[CH.twoAt]!).applyQuaternion(qHand).add(main); to.lerp(tmp, t); qh.slerp(qHand, t); }
    const e = p[o + 6]!;
    front.set(-side * (0.35 + 0.75 * e), 0.62 - 1.0 * e, 0.62 - 0.3 * e);
    twoBone(s.upperArm, s.foreArm, -1, qa, qb);
    bones[pad + 1]!.quaternion.copy(qa);
    bones[pad]!.quaternion.slerpQuaternions(IDENT, qa, 0.42);
    bones[pad + 2]!.quaternion.copy(qa).invert().multiply(qb);
    bones[pad + 3]!.quaternion.copy(qb).invert().multiply(qh);
  }
}
