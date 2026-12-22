import * as THREE from 'three';
import { CH, type Pose } from './channels.ts';
import { B, type Joint, type Rig, type SkeletonInstance } from './rig.ts';

/** Pose channels → bone transforms. Two-bone IK for arms (in the grip frame) and legs (in root space). */

const X = new THREE.Vector3(), Y = new THREE.Vector3(), Z = new THREE.Vector3();
const M = new THREE.Matrix4(), E = new THREE.Euler(0, 0, 0, 'YXZ');
const from = new THREE.Vector3(), to = new THREE.Vector3(), mid = new THREE.Vector3(), front = new THREE.Vector3(), dir = new THREE.Vector3(), bend = new THREE.Vector3();
const qa = new THREE.Quaternion(), qb = new THREE.Quaternion(), qp = new THREE.Quaternion(), qh = new THREE.Quaternion(), qHand = new THREE.Quaternion(), qFoot = new THREE.Quaternion();
const IDENT = new THREE.Quaternion();
const tmpDir = new THREE.Vector3(), mainGrip = new THREE.Vector3();
const chestM = new THREE.Matrix4(), qChest = new THREE.Quaternion(), qGrip = new THREE.Quaternion();
const GRIP_FOLLOW = 0.25;
const hipsM = new THREE.Matrix4(), one = new THREE.Vector3(1, 1, 1);

/** Orientation whose -y runs along `d` and whose +z leans toward `f`. */
function aim(d: THREE.Vector3, f: THREE.Vector3, out: THREE.Quaternion): void {
  Y.copy(d).negate();
  X.crossVectors(Y, f);
  if (X.lengthSq() < 1e-8) X.set(1, 0, 0);
  X.normalize();
  Z.crossVectors(X, Y);
  out.setFromRotationMatrix(M.makeBasis(X, Y, Z));
}

/**
 * Solve a hinge chain from `from` to `to`. `front` is where the limb's +z should face; the joint
 * itself moves along `sign * front` (+1 knees, -1 elbows). Unreachable targets straighten the limb.
 */
function twoBone(l1: number, l2: number, sign: number, out1: THREE.Quaternion, out2: THREE.Quaternion): void {
  dir.subVectors(to, from);
  const reach = (l1 + l2) * 0.9995;
  const d = Math.min(reach, Math.max(Math.abs(l1 - l2) + 0.02, dir.length()));
  dir.normalize();
  bend.copy(front).addScaledVector(dir, -front.dot(dir));
  if (bend.lengthSq() < 1e-6) bend.set(0, 0, 1).addScaledVector(dir, -dir.z);
  bend.normalize();
  const a = (l1 * l1 - l2 * l2 + d * d) / (2 * d);
  const h = Math.sqrt(Math.max(0, l1 * l1 - a * a));
  mid.copy(from).addScaledVector(dir, a).addScaledVector(bend, h * sign);
  const f = bend;
  aim(tmpDir.copy(mid).sub(from).normalize(), f, out1);
  to.copy(from).addScaledVector(dir, d);
  aim(tmpDir.copy(to).sub(mid).normalize(), f, out2);
}
function setEuler(b: Joint, x: number, y: number, z: number): void {
  b.quaternion.setFromEuler(E.set(x, y, z, 'YXZ'));
}

export function solvePose(rig: Rig, inst: SkeletonInstance, p: Pose, plant?: Float32Array): void {
  const s = rig.spec, bones = inst.bones, rest = rig.rest;

  // Squash keeps volume: short and wide on landing, tall and thin on a jump.
  const root = bones[B.root]!, sq = 1 + p[CH.squash]!, w = 1 / Math.sqrt(sq);
  root.position.set(p[CH.rootX]!, p[CH.rootY]!, p[CH.rootZ]!);
  root.scale.set(w, sq, w);
  setEuler(root, p[CH.rootRx]!, p[CH.rootRy]!, p[CH.rootRz]!);

  const hips = bones[B.hips]!;
  hips.position.set(p[CH.hipX]!, s.hipY + p[CH.hipY]!, p[CH.hipZ]!);
  setEuler(hips, p[CH.hipRx]!, p[CH.hipRy]!, p[CH.hipRz]!);
  setEuler(bones[B.spine]!, p[CH.spRx]!, p[CH.spRy]!, p[CH.spRz]!);
  setEuler(bones[B.chest]!, p[CH.chRx]!, p[CH.chRy]!, p[CH.chRz]!);
  setEuler(bones[B.head]!, p[CH.hdRx]!, p[CH.hdRy]!, p[CH.hdRz]!);

  // Grip frame: sits at the chest and turns with it, but ignores most of its pitch and roll. A
  // hunched brute and an upright knight can then share "swing level" and "smash the ground" keys.
  qChest.copy(hips.quaternion).multiply(bones[B.spine]!.quaternion).multiply(bones[B.chest]!.quaternion);
  E.setFromQuaternion(qChest, 'YXZ');
  qGrip.setFromEuler(E.set(E.x * GRIP_FOLLOW, E.y, E.z * GRIP_FOLLOW, 'YXZ'));
  qChest.invert();
  qGrip.premultiply(qChest);

  const planted = plant ? p[CH.plant]! : 0;
  if (planted > 0) {
    // Chest frame in root space, inverted, so ground-space knuckle targets can feed the arm solver.
    chestM.compose(hips.position, hips.quaternion, one);
    for (let b: number = B.spine; b <= B.chest; b++) chestM.multiply(M.compose(bones[b]!.position, bones[b]!.quaternion, one));
    chestM.invert();
  }

  // Arms.
  const shY = s.shoulderY - s.chestY, shZ = s.shoulderZ ?? 0;
  for (let side = -1; side <= 1; side += 2) {
    const o = side < 0 ? CH.rx : CH.lx, pad = side < 0 ? B.padR : B.padL;
    from.set(side * s.shoulderX, shY, shZ);
    to.set(p[o]!, p[o + 1]!, p[o + 2]!).applyQuaternion(qGrip);
    qh.setFromEuler(E.set(p[o + 4]!, p[o + 3]!, p[o + 5]!, 'YXZ')).premultiply(qGrip);
    if (planted > 0) {
      const k = side < 0 ? 0 : 3;
      to.lerp(tmpDir.set(plant![k]!, plant![k + 1]!, plant![k + 2]!).applyMatrix4(chestM), planted);
      qh.slerp(qChest, planted);
    }
    if (side < 0) { qHand.copy(qh); mainGrip.copy(to); }
    else if (p[CH.two]! > 0.001) {
      const t = p[CH.two]!;
      tmpDir.set(0, 0, p[CH.twoAt]!).applyQuaternion(qHand).add(mainGrip);
      to.lerp(tmpDir, t);
      qh.slerp(qHand, t);
    }
    // Elbow: hangs down-back by default; lifting swings it out to the side and up.
    const e = p[o + 6]!;
    front.set(-side * (0.35 + 0.75 * e), 0.62 - 1.0 * e, 0.62 - 0.3 * e);
    twoBone(s.upperArm, s.foreArm, -1, qa, qb);
    bones[pad + 1]!.quaternion.copy(qa);
    // Pauldrons ride the shoulder but only part of the way, so they never bury the head.
    bones[pad]!.quaternion.slerpQuaternions(IDENT, qa, 0.42);
    bones[pad + 2]!.quaternion.copy(qa).invert().multiply(qb);
    bones[pad + 3]!.quaternion.copy(qb).invert().multiply(qh);
  }

  // Legs. Feet are pinned in root space; hips move over them.
  hipsM.compose(hips.position, hips.quaternion, one);
  qp.copy(hips.quaternion).invert();
  for (let side = -1; side <= 1; side += 2) {
    const o = side < 0 ? CH.fRx : CH.fLx, leg = side < 0 ? B.legR : B.legL;
    from.set(rest[leg * 3]!, rest[leg * 3 + 1]! - s.hipY, 0).applyMatrix4(hipsM);
    const pitch = p[o + 3]!, yaw = p[o + 4]!, c = Math.cos(pitch), sn = Math.sin(pitch);
    // Roll over the ball or the heel so the sole never sinks: pivot is whichever end is down.
    const piv = pitch > 0 ? s.toe : -s.heel;
    const ay = s.ankle * c + piv * sn, az = piv + s.ankle * sn - piv * c;
    const cy = Math.cos(yaw), sy = Math.sin(yaw);
    to.set(rest[(leg + 2) * 3]! + p[o]! + az * sy, p[o + 1]! + ay, p[o + 2]! + az * cy);
    qFoot.setFromEuler(E.set(pitch, yaw, 0, 'YXZ'));
    front.set(Math.sin(yaw) + side * 0.12, 0.05, Math.cos(yaw));
    twoBone(s.thigh, s.shin, 1, qa, qb);
    bones[leg]!.quaternion.copy(qp).multiply(qa);
    bones[leg + 1]!.quaternion.copy(qa).invert().multiply(qb);
    bones[leg + 2]!.quaternion.copy(qb).invert().multiply(qFoot);
  }
}
