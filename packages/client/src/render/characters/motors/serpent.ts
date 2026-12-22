import * as THREE from 'three';
import type { AnimSet } from '../animator.ts';
import { CH, type Pose } from '../channels.ts';
import { newGait } from '../locomotion.ts';
import type { SerpentPlan } from '../plansMore.ts';
import { B, type Rig, type SkeletonInstance } from '../rig.ts';
import type { Ground, Motor } from './motor.ts';

/**
 * No legs at all. The body lies along a wave, and as it goes forward the wave stays where it is on
 * the ground: every vertebra passes through the place the one before it has left. That is what a
 * snake does, and it is why it does not slide.
 *
 * Bones: `hips` is where the neck leaves the ground, `spine`, `chest`, `head` rise from it, `s0…`
 * trail behind. Channels: `hip*` moves that root, `spRx`, `chRx`, `hdRx` shape the raised part (it
 * leans back and curls forward again), `limp` lays everything flat, `draw` 1 lays the body in a
 * ring round the neck, 0 lets it run out behind.
 */
const E = new THREE.Euler(0, 0, 0, 'YXZ'), q = new THREE.Quaternion(), qw = new THREE.Quaternion(), P = new THREE.Vector3(), v = new THREE.Vector3(), prev = new THREE.Vector3(), X = new THREE.Vector3(), Y = new THREE.Vector3(0, 1, 0), Z = new THREE.Vector3(), M = new THREE.Matrix4();

export function serpentMotor(rig: Rig, inst: SkeletonInstance, set: AnimSet, seed: number): Motor {
  const plan = rig.spec.plan as SerpentPlan, gait = newGait(), { bones } = inst, segs = Array.from({ length: plan.n }, (_, i) => rig.index[`s${i}`]!), add = (p: Pose, c: number, x: number): void => { p[c] = p[c]! + x; };
  const [y0] = plan.base, k = (Math.PI * 2) / plan.wave;
  let dist = 0, spin = 0, yaw = NaN, clock = 0, fast = 0;
  return {
    gait,
    breathe(p, time, r) {
      clock = time;
      const a = Math.sin(time * set.idle.rate + seed), a2 = Math.sin(time * set.idle.rate * 0.53 + seed * 2), b = set.idle.sway * (1 - 0.5 * gait.w);
      add(p, CH.spRz, a2 * 0.05 * b); add(p, CH.chRz, -a2 * 0.07 * b); add(p, CH.chRy, a2 * 0.1 * b * (1 - r * 0.6)); add(p, CH.hdRy, -a2 * 0.06 * b); add(p, CH.spRx, a * 0.02 * set.idle.breath); add(p, CH.chRx, -a * 0.03 * set.idle.breath); add(p, CH.hdRx, a * 0.02 * set.idle.breath);
    },
    walk(p, dt, speed, m: Ground) {
      if (Number.isNaN(yaw)) yaw = m.yaw;
      let dy = m.yaw - yaw; while (dy > Math.PI) dy -= Math.PI * 2; while (dy < -Math.PI) dy += Math.PI * 2; yaw = m.yaw;
      if (dt > 0) spin += (THREE.MathUtils.clamp(dy / dt, -5, 5) - spin) * (1 - Math.exp(-dt * 6));
      const on = speed > 0.15 && m.grounded ? 1 : 0, e = 1 - Math.exp(-dt * 7);
      gait.w += (on - gait.w) * e; fast += (Math.min(1, speed / 6) - fast) * e;
      const fwd = Math.cos(m.moveAngle);
      dist += speed * dt * (fwd < -0.3 ? -1 : 1);
      const before = Math.floor(dist / plan.wave - speed * dt / plan.wave); if (on && Math.floor(dist / plan.wave) !== before) gait.steps++;
      const w = gait.w, s = Math.sin(k * dist);
      // The front rides the same wave, damped: the head stays on its prey.
      add(p, CH.hipX, plan.amp * 0.4 * s * w); add(p, CH.hipRy, -plan.amp * 0.4 * k * Math.cos(k * dist) * w * 0.7); add(p, CH.chRy, plan.amp * 0.3 * k * Math.cos(k * dist) * w);
      add(p, CH.spRx, set.gait.lean * fast * w); add(p, CH.chRx, -set.gait.lean * 0.4 * fast * w); add(p, CH.hdRx, -set.gait.lean * 0.6 * fast * w); add(p, CH.chRy, spin * 0.06); add(p, CH.draw, -0.55 * w);
      // Burrowers go under when they are in a hurry.
      add(p, CH.hipY, -set.gait.bob * w);
    },
    air(p, a, u) { add(p, CH.spRx, -a * 0.3 * u); add(p, CH.hipY, a * 0.1); },
    flinch(p, e, back, side) { add(p, CH.spRx, -0.24 * e * back); add(p, CH.chRx, -0.34 * e * back); add(p, CH.hdRx, 0.44 * e * back); add(p, CH.chRy, 0.4 * e * side); add(p, CH.hdRz, 0.3 * e * side); add(p, CH.jaw, 0.5 * e); },
    stun(p, w, time) { const s = Math.sin(time * 4.2), c = Math.cos(time * 4.2); add(p, CH.spRx, 0.2 * w); add(p, CH.spRz, s * 0.16 * w); add(p, CH.chRz, -c * 0.2 * w); add(p, CH.hdRx, (0.3 + 0.2 * c) * w); add(p, CH.hdRz, s * 0.4 * w); add(p, CH.jaw, 0.4 * w); },
    spring(p, x) { add(p, CH.spRx, -x * 0.9); add(p, CH.hipY, x * 0.4); },
    solve(p) {
      const root = bones[B.root]!, sq = 1 + p[CH.squash]!, wd = 1 / Math.sqrt(sq);
      root.position.set(p[CH.rootX]!, p[CH.rootY]!, p[CH.rootZ]!); root.scale.set(wd, sq, wd); root.quaternion.setFromEuler(E.set(p[CH.rootRx]!, p[CH.rootRy]!, p[CH.rootRz]!));
      const hips = bones[B.hips]!;
      hips.position.set(p[CH.hipX]!, y0 + p[CH.hipY]!, plan.base[1] + p[CH.hipZ]!); hips.quaternion.setFromEuler(E.set(p[CH.hipRx]!, p[CH.hipRy]!, p[CH.hipRz]!));
      bones[B.spine]!.quaternion.setFromEuler(E.set(p[CH.spRx]!, p[CH.spRy]!, p[CH.spRz]!)); bones[B.chest]!.quaternion.setFromEuler(E.set(p[CH.chRx]!, p[CH.chRy]!, p[CH.chRz]!)); bones[B.head]!.quaternion.setFromEuler(E.set(p[CH.hdRx]!, p[CH.hdRy]!, p[CH.hdRz]!));
      // Everything behind the root, segment by segment in root space: a wave on the ground, drawn in tight when it stands its ground.
      const w = gait.w, draw = Math.min(1, Math.max(0, p[CH.draw]!)), limp = Math.min(1, Math.max(0, p[CH.limp]!)), ring = Math.min(1, draw * 1.5) * (1 - w) * (1 - limp), amp = plan.amp * (0.7 + 0.3 * w) * (1 - 0.25 * limp), step = plan.len;
      prev.copy(hips.position); let zc = 0, turn = Math.PI;
      qw.copy(hips.quaternion);
      for (let i = 0; i < segs.length; i++) {
        const b = bones[segs[i]!]!, at = (i + 1) * step, u = (i + 1) / segs.length, grow = Math.min(1, u * 3.2), wob = Math.sin(clock * 0.7 + i * 0.5) * 0.02 * (1 - limp);
        // How far back this one lies: the more it winds, the less ground it covers.
        const slope = amp * k * Math.cos(k * (at - dist)), adv = step / Math.sqrt(1 + slope * slope * grow);
        zc -= adv;
        const lx = (Math.sin(k * (at - dist)) + Math.sin(k * dist) * (1 - grow)) * amp * grow + wob + p[CH.hipX]! * (1 - grow), ly = plan.lie(u) + (i === 0 ? (hips.position.y - plan.lie(u)) * 0.35 * (1 - limp) : 0);
        P.set(lx - spin * 0.05 * at * at * 0.12, ly, plan.base[1] + p[CH.hipZ]! * (1 - Math.min(1, u * 2)) + zc);
        // The ring: out behind the neck, then round it, a little wider with every length so that the tail comes to lie outside.
        const r = Math.min(at * 0.95, plan.loop * (0.92 + 0.4 * u)); turn += at < plan.loop ? 0.12 : step / r;
        P.x += (Math.sin(turn) * r + wob - P.x) * ring; P.z += (Math.cos(turn) * r + plan.base[1] - P.z) * ring;
        // Whatever the target, the next vertebra is one vertebra away.
        v.copy(P).sub(prev); const far = Math.hypot(v.x, v.z) || 1; P.x = prev.x + (v.x / far) * step; P.z = prev.z + (v.z / far) * step;
        // Points back at whoever leads: rest pose lies along -z.
        Z.copy(prev).sub(P); const l = Z.length() || 1; Z.divideScalar(l); X.crossVectors(Y, Z).normalize(); v.crossVectors(Z, X); q.setFromRotationMatrix(M.makeBasis(X, v, Z));
        b.position.copy(P); b.quaternion.copy(q);
        prev.copy(P);
      }
    },
  };
}
