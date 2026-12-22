import type { AnimSet } from '../animator.ts';
import { CH, type Pose } from '../channels.ts';
import { newGait } from '../locomotion.ts';
import type { Rig, SkeletonInstance } from '../rig.ts';
import { solvePose } from '../solve.ts';
import type { Motor } from './motor.ts';

/**
 * Something without a skeleton. It gets about by falling forward and catching up with itself: the
 * mass gathers, stands up, topples ahead and flattens. The layers follow one another by a quarter of
 * a beat, so the top is always late.
 */
export function blobMotor(rig: Rig, inst: SkeletonInstance, set: AnimSet, seed: number): Motor {
  const gait = newGait(), H = rig.spec.neckY, st = set.gait;
  const add = (p: Pose, c: number, v: number): void => { p[c] = p[c]! + v; };
  return {
    gait,
    breathe(p, time, r) {
      const b = set.idle.breath, still = 1 - gait.w * 0.7, a = time * set.idle.rate, w = set.idle.sway * still * (1 - 0.4 * r);
      add(p, CH.squash, Math.sin(a) * 0.035 * b * still);
      add(p, CH.hipRz, Math.sin(a * 0.61 + seed) * 0.03 * w); add(p, CH.spRz, Math.sin(a * 0.61 + seed - 0.8) * 0.06 * w); add(p, CH.chRz, Math.sin(a * 0.61 + seed - 1.6) * 0.1 * w); add(p, CH.hdRz, Math.sin(a * 0.61 + seed - 2.4) * 0.14 * w);
      add(p, CH.spRx, Math.sin(a * 0.83 + seed) * 0.03 * w); add(p, CH.chRx, Math.sin(a * 0.83 + seed - 0.9) * 0.06 * w); add(p, CH.hdRx, Math.sin(a * 0.83 + seed - 1.8) * 0.08 * w);
      const o = Math.sin(a * 0.9) * 0.03 * b * H; add(p, CH.ry, o); add(p, CH.ly, -o);
    },
    walk(p, dt, speed, m) {
      const k = 1 - Math.exp(-dt * 10), on = speed > 0.15 && m.grounded ? 1 : 0;
      if (on) { gait.dirX += (Math.sin(m.moveAngle) - gait.dirX) * k; gait.dirZ += (Math.cos(m.moveAngle) - gait.dirZ) * k; }
      gait.w += (on - gait.w) * k;
      const fast = Math.min(1, speed / (H * 5)), cycle = H * st.stride * gait.step * (0.9 + 1.1 * fast), before = gait.phase;
      gait.phase = (gait.phase + (speed / cycle) * dt) % 1;
      if (on && gait.phase < before) gait.steps++;
      const ph = gait.phase * Math.PI * 2, w = gait.w, s = Math.sin(ph), l = st.lean * (0.5 + 0.5 * fast) * w, dz = gait.dirZ, dx = gait.dirX;
      add(p, CH.squash, st.bob * w * (s - 0.25)); add(p, CH.rootZ, -Math.cos(ph) * 0.07 * H * dz * w); add(p, CH.rootX, -Math.cos(ph) * 0.07 * H * dx * w);
      // Every layer leans by itself, the lower ones first.
      add(p, CH.hipRx, l * dz * (0.3 - 0.3 * Math.cos(ph))); add(p, CH.spRx, l * dz * (0.4 - 0.6 * Math.cos(ph - 0.7))); add(p, CH.chRx, l * dz * (0.3 - 0.8 * Math.cos(ph - 1.4))); add(p, CH.hdRx, -l * dz * (0.5 + 0.7 * Math.cos(ph - 2.1)));
      add(p, CH.hipRz, -l * dx * 0.5); add(p, CH.spRz, -l * dx * (0.3 - 0.4 * Math.cos(ph - 0.7)));
      add(p, CH.rz, l * H * 0.2); add(p, CH.lz, l * H * 0.2);
    },
    air(p, a, up) { add(p, CH.squash, a * (0.22 * up - 0.06)); },
    flinch(p, e, back, side) { add(p, CH.squash, -0.16 * e); add(p, CH.spRx, -0.3 * e * back); add(p, CH.chRx, -0.4 * e * back); add(p, CH.hdRx, 0.3 * e * back); add(p, CH.chRz, 0.35 * e * side); add(p, CH.hdRz, -0.3 * e * side); add(p, CH.jaw, 0.4 * e); },
    stun(p, w, time) { const s = Math.sin(time * 4.4), c = Math.cos(time * 4.4); add(p, CH.squash, -0.12 * w); add(p, CH.spRz, s * 0.1 * w); add(p, CH.chRz, Math.sin(time * 4.4 - 0.8) * 0.18 * w); add(p, CH.hdRz, Math.sin(time * 4.4 - 1.6) * 0.24 * w); add(p, CH.chRx, c * 0.12 * w); },
    spring(p, x) { add(p, CH.squash, Math.max(-0.45, x * 1.6)); add(p, CH.chRx, -x * 0.5); },
    solve(p) { solvePose(rig, inst, p); },
  };
}
