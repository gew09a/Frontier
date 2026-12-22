import * as THREE from 'three';

/**
 * Two-bone chains, shared by arms, legs, paws and spider legs. The inputs are module vectors on
 * purpose: this runs up to eight times per body per frame and must not allocate.
 */
export const from = new THREE.Vector3(), to = new THREE.Vector3(), front = new THREE.Vector3();
const X = new THREE.Vector3(), Y = new THREE.Vector3(), Z = new THREE.Vector3(), M = new THREE.Matrix4();
const mid = new THREE.Vector3(), dir = new THREE.Vector3(), bend = new THREE.Vector3(), seg = new THREE.Vector3();

/** Orientation whose -y runs along `d` and whose +z leans toward `f`. */
export function aim(d: THREE.Vector3, f: THREE.Vector3, out: THREE.Quaternion): void {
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
export function twoBone(l1: number, l2: number, sign: number, out1: THREE.Quaternion, out2: THREE.Quaternion): void {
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
  aim(seg.copy(mid).sub(from).normalize(), f, out1);
  to.copy(from).addScaledVector(dir, d);
  aim(seg.copy(to).sub(mid).normalize(), f, out2);
}
