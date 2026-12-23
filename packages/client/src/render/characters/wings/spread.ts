import * as THREE from 'three';
import type { V3 } from '../../materials/geo/index.ts';
import type { Rig, SkeletonInstance } from '../rig.ts';
import type { WingPlan } from './plan.ts';
import type { FlightStyle } from './style.ts';

/**
 * One wing: from the numbers a pose holds to the joints of an arm and its fingers. There are two
 * poses of the whole wing at any time, folded and in the air, and every bone turns from one to the
 * other in its own share of the way, shoulder first and fingers last: that is how a wing opens.
 */
export interface WingPose {
  /** 0 spread … 1 folded. */ fold: number;
  up: number; sweep: number; twist: number; cup: number;
  /** Bends that trail behind the beat: elbow, wrist, fingers. */ elbow: number; wrist: number; tip: number;
  /** Drawn in on the way up, 0..1. */ flex: number;
}
export const newWingPose = (): WingPose => ({ fold: 1, up: 0, sweep: 0, twist: 0, cup: 0, elbow: 0, wrist: 0, tip: 0, flex: 0 });

const ease = (a: number, b: number, x: number): number => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
const M = new THREE.Matrix4(), X = new THREE.Vector3(), Y = new THREE.Vector3(), Z = new THREE.Vector3(), E = new THREE.Euler(0, 0, 0, 'ZYX');
const UP = new THREE.Vector3(0, 1, 0);
/** Frame whose x runs along `d` and whose y leans to `n`. */
function frame(d: THREE.Vector3, n: THREE.Vector3, out: THREE.Quaternion): THREE.Quaternion {
  X.copy(d).normalize(); Z.crossVectors(X, n);
  if (Z.lengthSq() < 1e-8) Z.set(0, 0, 1);
  Z.normalize(); Y.crossVectors(Z, X);
  return out.setFromRotationMatrix(M.makeBasis(X, Y, Z));
}
const A = new THREE.Quaternion(), G = new THREE.Quaternion(), P = new THREE.Quaternion(), H = new THREE.Quaternion(), air = new THREE.Quaternion(), tmp = new THREE.Vector3(), nrm = new THREE.Vector3(), way = new THREE.Vector3(), mid = new THREE.Vector3(), reach = new THREE.Vector3(), elbowWay = new THREE.Vector3();

export interface Wing { solve(w: WingPose, wrist: THREE.Vector3 | null): void }

/** `wrist` in the space of the ribs, if the wing also carries the front of its owner. */
export function createWing(rig: Rig, inst: SkeletonInstance, plan: WingPlan, st: FlightStyle, d: -1 | 1): Wing {
  const n = d < 0 ? 'R' : 'L', { bones } = inst, bone = (s: string) => bones[rig.index[`${s}${n}`]!]!;
  const joints = [bone('w0'), bone('w1'), bone('w2')], fingers = plan.fingers.map((_, i) => [bone(`f${i}`), bone(`f${i}b`)] as const), thumb = plan.walks ? bone('pw') : null, quills = plan.feathered ? [bone('s0'), bone('s1')] : [];
  const flat = (f: readonly [number, number]): THREE.Vector3 => new THREE.Vector3(d * f[0], 0, f[1]);
  const home = (v: THREE.Vector3): THREE.Quaternion => frame(v, UP, new THREE.Quaternion()).invert();
  const l0 = Math.hypot(...plan.elbow), l1 = Math.hypot(...plan.wrist);
  const rest = [home(flat(plan.elbow)), home(flat(plan.wrist)), home(flat(plan.fingers[0]!))], restF = plan.fingers.map((f) => home(flat(f)));
  /** Across a finger, in the wing: bending about it lifts or drops the tip. */
  const across = plan.fingers.map((f) => new THREE.Vector3().crossVectors(flat(f).normalize(), UP).normalize());
  const side = (v: V3): THREE.Vector3 => new THREE.Vector3(d * v[0], v[1], v[2]).normalize();
  const fold = { arm: side(st.fold.arm), fore: side(st.fold.fore), hand: side(st.fold.hand), face: side(st.fold.face) };
  const folded = [new THREE.Quaternion(), new THREE.Quaternion(), new THREE.Quaternion()], foldedF = plan.fingers.map(() => new THREE.Quaternion());
  const lay = (out: THREE.Quaternion, dir: THREE.Vector3, face: THREE.Vector3, r: THREE.Quaternion) => frame(dir, face, out).multiply(r);
  lay(folded[0]!, fold.arm, fold.face, rest[0]!); lay(folded[1]!, fold.fore, fold.face, rest[1]!);
  const m = plan.fingers.length;
  /** Folded fingers lie side by side, the first one outermost along the leading edge. */
  const layHand = (hand: THREE.Vector3, face: THREE.Vector3): void => {
    lay(folded[2]!, hand, face, rest[2]!);
    for (let i = 0; i < m; i++) { way.copy(hand).applyAxisAngle(face, d * st.fold.fan * i); lay(foldedF[i]!, way, face, restF[i]!); }
  };
  layHand(fold.hand, fold.face);
  const live = [new THREE.Quaternion(), new THREE.Quaternion(), new THREE.Quaternion()], shoulder = joints[0]!.position;

  return {
    solve(w, wrist) {
      if (wrist) {
        // Standing on it: the elbow goes wherever shoulder and wrist leave it room, out and up.
        reach.subVectors(wrist, shoulder);
        const dist = Math.min((l0 + l1) * 0.999, Math.max(Math.abs(l0 - l1) + 0.02, reach.length()));
        reach.normalize(); elbowWay.set(d * 0.75, 0.42, -0.62).addScaledVector(reach, -elbowWay.dot(reach)); elbowWay.normalize();
        const a = (l0 * l0 - l1 * l1 + dist * dist) / (2 * dist), h = Math.sqrt(Math.max(0, l0 * l0 - a * a));
        mid.copy(reach).multiplyScalar(a).addScaledVector(elbowWay, h);
        nrm.copy(fold.face);
        lay(folded[0]!, mid, nrm, rest[0]!);
        tmp.copy(reach).multiplyScalar(dist).sub(mid);
        lay(folded[1]!, tmp, nrm, rest[1]!);
        layHand(fold.hand, fold.face);
      }
      const open = 1 - Math.min(1, Math.max(0, w.fold)), fx = w.flex;
      // In the air: every joint adds its own bend to the one before it.
      A.setFromEuler(E.set(-w.twist, -d * (w.sweep - 0.28 * fx), d * w.up));
      P.identity();
      for (let i = 0; i < 3; i++) {
        if (i === 1) A.multiply(G.setFromEuler(E.set(0, -d * 0.55 * fx, d * (w.elbow + w.cup * 0.25))));
        if (i === 2) A.multiply(G.setFromEuler(E.set(0, d * 0.75 * fx, d * (w.wrist + w.cup * 0.45))));
        live[i]!.slerpQuaternions(folded[i]!, A, i === 0 ? ease(0, 0.8, open) : i === 1 ? ease(0.05, 0.92, open) : ease(0.2, 1, open));
        joints[i]!.quaternion.copy(P.invert()).multiply(live[i]!);
        P.copy(live[i]!);
      }
      const e = ease(0.25, 1, open);
      if (thumb) thumb.quaternion.copy(live[1]!).invert().multiply(H.setFromEuler(E.set(0, d * 0.35, 0)).slerp(A, ease(0.1, 0.6, open)));
      for (let i = 0; i < m; i++) {
        const [root, outer] = fingers[i]!, t = m > 1 ? i / (m - 1) : 0;
        H.copy(A).multiply(G.setFromEuler(E.set(0, -d * 0.42 * fx * t, 0))).multiply(G.setFromAxisAngle(across[i]!, w.tip * 0.5 + w.cup * 0.2));
        H.slerpQuaternions(foldedF[i]!, air.copy(H), e);
        root.quaternion.copy(P).invert().multiply(H);
        outer.quaternion.setFromAxisAngle(across[i]!, (w.tip + w.cup * 0.35 - 0.07) * e - 0.1 * (1 - e));
        if (i === m - 1) for (let j = 0; j < quills.length; j++) {
          // Shorter quills point between where the last long ones do and where the forearm lets them.
          tmp.set(0, 0, 0);
          G.slerpQuaternions(live[1]!, H, (0.25 + 0.4 * j) * e + (0.85 + 0.05 * j) * (1 - e));
          quills[j]!.quaternion.copy(live[1]!).invert().multiply(G);
        }
      }
    },
  };
}
