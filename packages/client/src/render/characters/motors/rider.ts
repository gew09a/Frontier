import * as THREE from 'three';
import type { AnimSet } from '../animator.ts';
import { CH, newPose, type Pose } from '../channels.ts';
import { B, type Rig, type SkeletonInstance } from '../rig.ts';
import { solveArms } from './arms.ts';
import { beastMotor } from './beast.ts';
import type { Ground, Motor } from './motor.ts';

/**
 * Four legs below, a person above. The lower half is the beast motor on a pose of its own; the upper
 * half reads the clip like anybody on two legs. Channels: `sp*`, `ch*`, `hd*` and the hands are the
 * torso's, `hip*` and `root*` the whole animal's; `f*` still offsets the hind hooves, and `limp`
 * folds all four legs.
 */
const qRib = new THREE.Quaternion(), qChest = new THREE.Quaternion(), qUp = new THREE.Quaternion(), E = new THREE.Euler(0, 0, 0, 'YXZ');
const SHARED = [CH.rootX, CH.rootY, CH.rootZ, CH.rootRx, CH.rootRy, CH.rootRz, CH.squash, CH.hipX, CH.hipY, CH.hipZ, CH.hipRx, CH.hipRy, CH.hipRz, CH.fRx, CH.fRy, CH.fRz, CH.fRp, CH.fRh, CH.fLx, CH.fLy, CH.fLz, CH.fLp, CH.fLh, CH.limp];

export function riderMotor(rig: Rig, inst: SkeletonInstance, set: AnimSet, seed: number): Motor {
  const { bones } = inst, s = rig.spec, beast = beastMotor(rig, inst, set, seed, { padR: rig.index.fpR!, padL: rig.index.fpL! }), { gait } = beast;
  /** The animal's half of the pose. Filled anew every frame: what the clip says about the hips, what the gait makes of it. */
  const q = newPose();
  const down = (p: Pose): void => { q.fill(0); for (const c of SHARED) q[c] = p[c]!; q[CH.plant] = 1; };
  const up = (p: Pose): void => { for (const c of SHARED) p[c] = q[c]!; };
  const add = (p: Pose, c: number, v: number): void => { p[c] = p[c]! + v; };
  let lean = 0;
  return {
    gait,
    breathe(p, time, r) {
      down(p); beast.breathe(q, time, r); up(p);
      const b = set.idle.breath, a = Math.sin(time * set.idle.rate), a2 = Math.sin(time * set.idle.rate - 0.7), look = set.idle.sway * (1 - gait.w) * (1 - r * 0.8);
      add(p, CH.spRx, -a * 0.02 * b); add(p, CH.chRx, -a * 0.025 * b); add(p, CH.hdRx, a2 * 0.02 * b); add(p, CH.ry, a2 * 0.014 * b); add(p, CH.ly, a2 * 0.014 * b); add(p, CH.hdRy, (Math.sin(time * 0.43 + seed) + Math.sin(time * 0.71 + seed * 2)) * 0.13 * look);
    },
    walk(p, dt, speed, m: Ground) {
      down(p); beast.walk(q, dt, speed, m); up(p);
      const w = gait.w, run = gait.run, ph = gait.phase * Math.PI * 2, hw = w * (0.35 + 0.65 * run);
      // The rider half gives with the gallop and leans into the pace, as anyone would up there.
      lean += (Math.min(1, speed / 9) * w - lean) * (1 - Math.exp(-dt * 8));
      add(p, CH.spRx, lean * 0.26 + run * w * 0.07 * Math.cos(ph)); add(p, CH.chRx, lean * 0.08 - run * w * 0.05 * Math.cos(ph - 0.5)); add(p, CH.hdRx, -lean * 0.3); add(p, CH.chRy, 0.06 * Math.sin(ph) * w * (1 - run));
      for (const name in set.run) { const c = CH[name as keyof typeof CH], v = set.run[name as keyof typeof CH]!; if (c >= CH.rx) p[c] = p[c]! + (v - p[c]!) * hw; else p[c] = p[c]! + v * hw; }
      add(p, CH.ry, 0.03 * Math.cos(ph * 2) * w); add(p, CH.ly, 0.03 * Math.cos(ph * 2 - 0.4) * w);
    },
    air(p, a, u) { down(p); beast.air(q, a, u); for (const c of [CH.rx, CH.ry, CH.rz, CH.lx, CH.ly, CH.lz]) q[c] = 0; up(p); add(p, CH.spRx, a * (0.3 * u - 0.1)); },
    flinch(p, e, back, side) { add(p, CH.hipZ, -0.1 * e * back); add(p, CH.hipY, -0.05 * e); add(p, CH.spRx, -0.3 * e * back); add(p, CH.chRx, -0.3 * e * back); add(p, CH.chRy, 0.4 * e * side); add(p, CH.hdRx, 0.4 * e * back); add(p, CH.hdRy, -0.3 * e * side); add(p, CH.ry, 0.1 * e); add(p, CH.ly, 0.12 * e); add(p, CH.jaw, 0.3 * e); },
    stun(p, w, time) { const c = Math.cos(time * 4.8), n = Math.sin(time * 4.8); add(p, CH.hipY, -0.06 * w); add(p, CH.hipX, n * 0.05 * w); add(p, CH.spRx, (0.24 + c * 0.08) * w); add(p, CH.chRz, -n * 0.14 * w); add(p, CH.hdRx, (0.26 + c * 0.2) * w); add(p, CH.hdRz, n * 0.32 * w); add(p, CH.ly, -0.1 * w); },
    spring(p, x) { beast.spring(p, x); add(p, CH.chRx, Math.min(0, x) * 0.9); add(p, CH.spRx, -Math.min(0, x) * 0.8); },
    solve(p) {
      // The gait wrote its paws into `q`; the clip may have moved the hips since.
      for (const c of SHARED) q[c] = p[c]!;
      beast.solve(q);
      const hips = bones[B.hips]!, rib = bones[B.spine]!, chest = bones[B.chest]!;
      qRib.copy(hips.quaternion).multiply(rib.quaternion);
      // The torso stands up from the withers: two thirds of what the back does it lets pass underneath.
      qUp.copy(qRib).invert().slerp(chest.quaternion.identity(), 0.36);
      chest.quaternion.copy(qUp).multiply(qChest.setFromEuler(E.set(p[CH.spRx]! + p[CH.chRx]!, p[CH.spRy]! + p[CH.chRy]!, p[CH.spRz]! + p[CH.chRz]!)));
      bones[B.head]!.quaternion.setFromEuler(E.set(p[CH.hdRx]!, p[CH.hdRy]!, p[CH.hdRz]!));
      solveArms(s, bones, p, qChest.copy(qRib).multiply(chest.quaternion));
    },
  };
}
