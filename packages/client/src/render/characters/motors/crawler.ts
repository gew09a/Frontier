import * as THREE from 'three';
import type { AnimSet } from '../animator.ts';
import { CH, type Pose } from '../channels.ts';
import { from, front, to, twoBone } from '../ik.ts';
import { newGait } from '../locomotion.ts';
import type { CrawlerPlan } from '../plans.ts';
import { B, type Rig, type SkeletonInstance } from '../rig.ts';
import type { Ground, Motor } from './motor.ts';

/**
 * Eight legs. Two sets of four take turns, as in real spiders, each set a shade out of step with
 * itself so that it ripples instead of marching. Every foot stands still in the world while it is
 * down, turning on the spot included.
 *
 * Channels: `sp*` bends the abdomen, `hd*` and `jaw` the head and fangs, `r*`/`l*` offsets the
 * front pair of feet (for threatening and striking; `plant` 0 lets them go with the body), and
 * `limp` 1 folds all eight under the body, which is how spiders die.
 */
const TAU = Math.PI * 2;
const E = new THREE.Euler(0, 0, 0, 'YXZ'), foot = new THREE.Vector3(), v = new THREE.Vector3(), root3 = new THREE.Vector3(), out = new THREE.Vector3();
const qa = new THREE.Quaternion(), qb = new THREE.Quaternion(), qc = new THREE.Quaternion(), qInv = new THREE.Quaternion();
const DOWN = new THREE.Vector3(0, -1, 0), seg = new THREE.Vector3();

export function crawlerMotor(rig: Rig, inst: SkeletonInstance, set: AnimSet, seed: number): Motor {
  const plan = rig.spec.plan as CrawlerPlan, gait = newGait(), { bones } = inst, [bodyY, bodyZ] = plan.body;
  const legs = plan.legs.flatMap((l, j) => ([[-1, 'R'], [1, 'L']] as const).map(([d, n]) => ({
    l, j, d, bone: rig.index[`l${j}${n}0`]!, off: ((j + (d > 0 ? 1 : 0)) % 2) * 0.5 + j * 0.045,
    /** Where it stands, and which way it points. */
    x: d * (l.x + Math.sin(l.yaw) * l.reach), z: l.z + Math.cos(l.yaw) * l.reach, ox: d * Math.sin(l.yaw), oz: Math.cos(l.yaw),
  })));
  const reach = plan.legs[1]!.reach + plan.legs[1]!.x, claw = plan.claw;
  /** Foot offsets from the gait: x, y, z per leg. */
  const step = new Float32Array(legs.length * 3), last = new Float32Array(legs.length);
  let spin = 0, yaw = NaN, clock = 0;

  return {
    gait,
    breathe(p, time, r) {
      clock = time;
      const rate = set.idle.rate, b = set.idle.breath, still = 1 - gait.w, look = set.idle.sway * still;
      p[CH.hipY] = p[CH.hipY]! + Math.sin(time * rate) * 0.012 * b; p[CH.spRx] = p[CH.spRx]! + Math.sin(time * rate - 0.9) * 0.045 * b * (1 + r * 0.6);
      p[CH.hipRx] = p[CH.hipRx]! + Math.sin(time * rate * 0.5 + seed) * 0.02 * look; p[CH.hipRz] = p[CH.hipRz]! + Math.sin(time * 0.61 + seed) * 0.03 * look;
      p[CH.hipRy] = p[CH.hipRy]! + Math.sin(time * 0.37 + seed) * 0.07 * look * (1 - r * 0.7);
      // Front feet feel the air in turns, most of the time not at all.
      for (const [c, o] of [[CH.rx, 0], [CH.lx, 2.4]] as const) { const k = Math.max(0, Math.sin(time * 0.8 + seed + o)) ** 6 * look; p[c + 1] = p[c + 1]! + k * (0.16 + 0.05 * Math.sin(time * 9 + o)) * reach; p[c + 2] = p[c + 2]! + k * 0.12 * reach; }
    },
    walk(p, dt, speed, m: Ground) {
      if (Number.isNaN(yaw)) yaw = m.yaw;
      let dy = m.yaw - yaw;
      while (dy > Math.PI) dy -= TAU;
      while (dy < -Math.PI) dy += TAU;
      yaw = m.yaw;
      if (dt > 0) spin += (THREE.MathUtils.clamp(dy / dt, -7, 7) - spin) * (1 - Math.exp(-dt * 9));
      const k = 1 - Math.exp(-dt * 12);
      if (speed > 0.15) { gait.dirX += (Math.sin(m.moveAngle) - gait.dirX) * k; gait.dirZ += (Math.cos(m.moveAngle) - gait.dirZ) * k; }
      const pace = Math.max(speed, Math.abs(spin) * reach, 0.2), on = m.grounded && pace > 0.35 ? 1 : 0;
      gait.w += (on - gait.w) * (1 - Math.exp(-dt * (on ? 18 : 12)));
      if (gait.w < 0.002 && !on) { gait.w = 0; gait.phase = 0; last.fill(0); }
      const w = gait.w, fast = Math.min(1, pace / (reach * 5));
      const cycle = reach * set.gait.stride * gait.step * (0.75 + 1.0 * fast), duty = 0.62 - 0.12 * fast, held = (duty * cycle) / pace;
      gait.phase = (gait.phase + (pace / cycle) * dt) % 1;
      for (let i = 0; i < legs.length; i++) {
        const g = legs[i]!, ph = (gait.phase + 1 - (g.off % 1)) % 1, o = i * 3;
        if (ph < last[i]! - 0.5 && g.j === 1 && w > 0.3) gait.steps++;
        last[i] = ph;
        const gx = (gait.dirX * speed + spin * g.z) * held, gz = (gait.dirZ * speed - spin * g.x) * held;
        let along: number, up = 0;
        if (ph < duty) along = 0.5 - ph / duty;
        else { const u = (ph - duty) / (1 - duty); along = u * u * (3 - 2 * u) - 0.5; up = Math.sin(Math.PI * u ** 0.8) * reach * 0.2 * set.gait.lift * (0.75 + 0.5 * fast); }
        step[o] = gx * along * w; step[o + 1] = up * w; step[o + 2] = gz * along * w;
      }
      const ph = gait.phase * TAU;
      p[CH.hipY] = p[CH.hipY]! + Math.cos(2 * ph) * reach * 0.025 * set.gait.bob * w; p[CH.hipRz] = p[CH.hipRz]! + Math.sin(ph) * 0.035 * set.gait.sway * w;
      p[CH.hipRy] = p[CH.hipRy]! + Math.cos(ph) * 0.03 * set.gait.sway * w; p[CH.hipRx] = p[CH.hipRx]! + set.gait.lean * fast * w;
      p[CH.spRy] = p[CH.spRy]! - spin * 0.05 * w - Math.cos(ph) * 0.05 * set.gait.sway * w; p[CH.spRx] = p[CH.spRx]! - Math.sin(2 * ph) * 0.04 * w;
    },
    air(p, a, up) {
      p[CH.hipRx] = p[CH.hipRx]! - a * 0.4 * (up * 2 - 1); p[CH.plant] = p[CH.plant]! * (1 - a);
      for (const c of [CH.rx, CH.lx]) { p[c + 1] = p[c + 1]! + a * reach * 0.5; p[c + 2] = p[c + 2]! + a * reach * 0.3; }
      p[CH.limp] = p[CH.limp]! + a * 0.35 * up;
    },
    flinch(p, e, back, side) {
      const eb = e * back;
      p[CH.hipZ] = p[CH.hipZ]! - 0.12 * eb; p[CH.hipY] = p[CH.hipY]! - 0.07 * e; p[CH.hipRx] = p[CH.hipRx]! - 0.16 * eb; p[CH.hipRz] = p[CH.hipRz]! + 0.16 * e * side; p[CH.hipRy] = p[CH.hipRy]! + 0.14 * e * side;
      p[CH.spRx] = p[CH.spRx]! + 0.3 * e; p[CH.jaw] = p[CH.jaw]! + 0.5 * e; p[CH.ry] = p[CH.ry]! + 0.2 * e * reach; p[CH.ly] = p[CH.ly]! + 0.26 * e * reach;
    },
    stun(p, w, time) {
      const s = Math.sin(time * 4.8), c = Math.cos(time * 4.8);
      p[CH.hipY] = p[CH.hipY]! - 0.1 * w; p[CH.hipX] = p[CH.hipX]! + s * 0.06 * w; p[CH.hipZ] = p[CH.hipZ]! + c * 0.05 * w; p[CH.hipRz] = p[CH.hipRz]! + s * 0.16 * w; p[CH.hipRx] = p[CH.hipRx]! + c * 0.12 * w; p[CH.jaw] = p[CH.jaw]! + 0.4 * w;
    },
    spring(p, x) { p[CH.hipY] = p[CH.hipY]! + Math.max(-0.3, x * 1.2) * reach; p[CH.spRx] = p[CH.spRx]! - x * 0.8; },
    solve(p) {
      const root = bones[B.root]!, sq = 1 + p[CH.squash]!, wd = 1 / Math.sqrt(sq);
      root.position.set(p[CH.rootX]!, p[CH.rootY]!, p[CH.rootZ]!); root.scale.set(wd, sq, wd);
      root.quaternion.setFromEuler(E.set(p[CH.rootRx]!, p[CH.rootRy]!, p[CH.rootRz]!));
      const hips = bones[B.hips]!;
      hips.position.set(p[CH.hipX]!, bodyY + p[CH.hipY]!, bodyZ + p[CH.hipZ]!);
      hips.quaternion.setFromEuler(E.set(p[CH.hipRx]!, p[CH.hipRy]!, p[CH.hipRz]!));
      bones[B.spine]!.quaternion.setFromEuler(E.set(p[CH.spRx]!, p[CH.spRy]!, p[CH.spRz]!));
      bones[B.head]!.quaternion.setFromEuler(E.set(p[CH.hdRx]! + p[CH.chRx]! * 0.5, p[CH.hdRy]! + p[CH.chRy]! * 0.5, p[CH.hdRz]!));
      qInv.copy(hips.quaternion).invert();
      if (claw) for (const d of [-1, 1] as const) {
        // Held in front of the body and moving with it; elbows out and up, which is what a threat looks like from the side of the prey.
        const o = d < 0 ? CH.rx : CH.lx, pad = d < 0 ? B.padR : B.padL;
        from.set(d * claw.x, claw.y - bodyY, claw.z - bodyZ);
        to.set(d * claw.at[0] + p[o]!, claw.at[1] - bodyY + p[o + 1]!, claw.at[2] - bodyZ + p[o + 2]!);
        front.set(-d * 0.9, -0.55, 0.35);
        twoBone(claw.a, claw.b, -1, qa, qb);
        bones[pad + 1]!.quaternion.copy(qa); bones[pad + 2]!.quaternion.copy(qa).invert().multiply(qb);
        bones[pad + 3]!.quaternion.copy(qb).invert().multiply(qc.setFromEuler(E.set(p[o + 4]!, p[o + 3]!, p[o + 5]!)));
      }
      const limp = Math.min(1, Math.max(0, p[CH.limp]!)), plant = Math.min(1, Math.max(0, p[CH.plant]!));
      for (let i = 0; i < legs.length; i++) {
        const g = legs[i]!, { l } = g, o = i * 3;
        root3.set(g.d * l.x, l.y - bodyY, l.z - bodyZ).applyQuaternion(hips.quaternion).add(hips.position);
        foot.set(g.x + step[o]!, step[o + 1]!, g.z + step[o + 2]!);
        if (g.j === 0 && !claw) {
          const c = g.d < 0 ? CH.rx : CH.lx;
          foot.x += p[c]!; foot.y += p[c + 1]!; foot.z += p[c + 2]!;
          if (plant < 1) { v.set(foot.x, foot.y - bodyY, foot.z - bodyZ).applyQuaternion(hips.quaternion).add(hips.position); foot.lerp(v, 1 - plant); }
        }
        if (limp > 0) {
          // Folded: knees out and up, feet drawn together under the breast, never quite still at first.
          const t = 0.5 + 0.5 * Math.sin(clock * 11 + i * 2.3) * (1 - limp);
          v.set(g.ox * (l.x + l.a * 0.5), -(l.a * 0.62 + l.b * 0.35 + t * 0.03) + (l.y - bodyY), (l.z - bodyZ) + g.oz * l.a * 0.42).applyQuaternion(hips.quaternion).add(hips.position);
          foot.lerp(v, limp);
        }
        // The last link slants outward onto its point; limp, it hangs inward.
        out.set(g.ox, 0, g.oz);
        const slant = 0.3 * (1 - limp) - 0.7 * limp;
        seg.set(g.ox * slant, -1, g.oz * slant).normalize();
        if (limp > 0) { v.copy(seg).applyQuaternion(hips.quaternion); seg.lerp(v, limp).normalize(); }
        from.copy(root3);
        to.copy(foot).addScaledVector(seg, -l.c);
        // Knees go up, whichever way up the spider is.
        front.set(out.x * 0.25, 1, out.z * 0.25);
        if (limp > 0) { v.copy(front).applyQuaternion(hips.quaternion); front.lerp(v, limp); }
        twoBone(l.a, l.b, 1, qa, qb);
        qc.setFromUnitVectors(DOWN, seg);
        bones[g.bone]!.quaternion.copy(qInv).multiply(qa);
        bones[g.bone + 1]!.quaternion.copy(qa).invert().multiply(qb);
        bones[g.bone + 2]!.quaternion.copy(qb).invert().multiply(qc);
      }
    },
  };
}
