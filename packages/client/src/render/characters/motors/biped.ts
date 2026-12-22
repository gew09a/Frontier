import { CH } from '../channels.ts';
import type { AnimSet } from '../animator.ts';
import { applyGait, newGait } from '../locomotion.ts';
import type { Rig, SkeletonInstance } from '../rig.ts';
import { solvePose } from '../solve.ts';
import type { Motor } from './motor.ts';

/** Two legs, two hands. Knuckle-walkers are bipeds that plant their hands (`gait.quad`). */
export function bipedMotor(rig: Rig, inst: SkeletonInstance, set: AnimSet, seed: number): Motor {
  const gait = newGait(), leg = rig.spec.thigh + rig.spec.shin;
  return {
    gait,
    breathe(pose, time, r) {
      const still = 1 - gait.w;
      // Breathing: chest leads, shoulders and hands follow a beat later.
      const br = Math.sin(time * set.idle.rate), br2 = Math.sin(time * set.idle.rate - 0.7), sw = Math.sin(time * set.idle.rate * 0.37 + seed);
      const b = set.idle.breath * (1 + 0.35 * r);
      pose[CH.spRx] = pose[CH.spRx]! - br * 0.022 * b; pose[CH.chRx] = pose[CH.chRx]! - br * 0.03 * b;
      pose[CH.hipY] = pose[CH.hipY]! + br * 0.008 * b * still;
      pose[CH.ry] = pose[CH.ry]! + br2 * 0.014 * b; pose[CH.ly] = pose[CH.ly]! + br2 * 0.014 * b;
      pose[CH.hdRx] = pose[CH.hdRx]! + br2 * 0.025 * b;
      if (set.gait.hover) pose[CH.rootY] = pose[CH.rootY]! + set.gait.hover * (0.05 * Math.sin(time * 1.55) + 0.02 * Math.sin(time * 2.7 + 1));
      const idleSway = set.idle.sway * still;
      pose[CH.hipX] = pose[CH.hipX]! + sw * 0.02 * idleSway; pose[CH.hipRz] = pose[CH.hipRz]! + sw * 0.02 * idleSway;
      pose[CH.chRz] = pose[CH.chRz]! - sw * 0.02 * idleSway;
      pose[CH.hdRy] = pose[CH.hdRy]! + (Math.sin(time * 0.43 + seed * 1.7) + Math.sin(time * 0.71 + seed)) * 0.12 * idleSway * (1 - r * 0.8);
    },
    walk(pose, dt, speed, m) { applyGait(gait, rig.spec, set.gait, dt, speed, m.moveAngle, m.grounded, pose, set.run); },
    air(pose, air, up) {
      if (set.gait.hover) return;
      // Knees tuck on the way up, legs reach for the ground on the way down.
      const a = air * leg;
      pose[CH.fRy] = pose[CH.fRy]! + a * (0.2 + 0.28 * up); pose[CH.fLy] = pose[CH.fLy]! + a * (0.08 + 0.12 * up);
      pose[CH.fRz] = pose[CH.fRz]! + a * (0.32 * up - 0.02); pose[CH.fLz] = pose[CH.fLz]! - a * (0.42 * up + 0.1);
      pose[CH.fRp] = pose[CH.fRp]! + air * 0.35; pose[CH.fLp] = pose[CH.fLp]! + air * 0.8;
      pose[CH.spRx] = pose[CH.spRx]! + air * (0.16 - 0.12 * up); pose[CH.hdRx] = pose[CH.hdRx]! + air * (0.2 - 0.32 * up);
      pose[CH.ry] = pose[CH.ry]! + air * leg * 0.16; pose[CH.ly] = pose[CH.ly]! + air * leg * 0.2;
      pose[CH.lx] = pose[CH.lx]! + air * leg * 0.1; pose[CH.rx] = pose[CH.rx]! - air * leg * 0.08;
    },
    flinch(pose, e, back, side) {
      const eb = e * back;
      pose[CH.spRx] = pose[CH.spRx]! - 0.3 * eb; pose[CH.chRx] = pose[CH.chRx]! - 0.4 * eb; pose[CH.hdRx] = pose[CH.hdRx]! + 0.55 * eb;
      pose[CH.chRy] = pose[CH.chRy]! + 0.42 * e * side; pose[CH.chRz] = pose[CH.chRz]! + 0.16 * e * side; pose[CH.hdRy] = pose[CH.hdRy]! - 0.3 * e * side;
      pose[CH.hipZ] = pose[CH.hipZ]! - 0.13 * eb; pose[CH.hipY] = pose[CH.hipY]! - 0.07 * e;
      pose[CH.ry] = pose[CH.ry]! + 0.1 * e; pose[CH.ly] = pose[CH.ly]! + 0.13 * e; pose[CH.lz] = pose[CH.lz]! - 0.1 * e; pose[CH.rp] = pose[CH.rp]! - 0.35 * e;
    },
    stun(pose, w, time) {
      // Knees soft, head rolling in circles, weapon arm sagging.
      const s = Math.sin(time * 5.2), c = Math.cos(time * 5.2);
      pose[CH.hipY] = pose[CH.hipY]! - 0.07 * w; pose[CH.hipX] = pose[CH.hipX]! + s * 0.05 * w; pose[CH.hipRz] = pose[CH.hipRz]! - s * 0.07 * w;
      pose[CH.spRx] = pose[CH.spRx]! + (0.2 + c * 0.06) * w; pose[CH.chRz] = pose[CH.chRz]! - s * 0.14 * w;
      pose[CH.hdRx] = pose[CH.hdRx]! + (0.28 + c * 0.2) * w; pose[CH.hdRz] = pose[CH.hdRz]! + s * 0.34 * w;
      pose[CH.ry] = pose[CH.ry]! - 0.1 * w; pose[CH.ly] = pose[CH.ly]! - 0.1 * w; pose[CH.rp] = pose[CH.rp]! + 0.5 * w * (1 - pose[CH.two]!);
    },
    spring(pose, x) {
      // Hips absorb it, the silhouette squashes a little.
      pose[CH.hipY] = pose[CH.hipY]! + Math.max(-0.42, x * 1.5) * leg;
      pose[CH.spRx] = pose[CH.spRx]! - Math.min(0, x) * 1.1;
      pose[CH.squash] = pose[CH.squash]! + x * 0.35;
    },
    solve(pose) { solvePose(rig, inst, pose, set.gait.quad ? gait.plant : undefined); },
  };
}
