import * as THREE from 'three';
import type { AnimSet } from '../animator.ts';
import { CH, type Pose } from '../channels.ts';
import { from, front, to, twoBone } from '../ik.ts';
import { newGait } from '../locomotion.ts';
import { legTop, type BeastPlan } from '../plans.ts';
import { B, type Rig, type SkeletonInstance } from '../rig.ts';
import type { Ground, Motor } from './motor.ts';

/**
 * Four legs. The same promise as for two: a planted paw moves backward at exactly the ground speed,
 * turning included, so nothing skates. Walk, trot and gallop are one cycle whose footfalls slide
 * from one order to the next as speed grows; the back bends with it once it runs.
 *
 * Pose channels keep their names. `f*` offsets the hind paws, `r*` and `l*` the front paws (x, y, z
 * from where they stand; `rp`/`lp` folds the pastern). `plant` 1 pins the front paws to the ground,
 * 0 lets them go with the ribcage: rearing, leaping.
 */
export interface BeastStyle {
  /** Trot from here on, gallop from there on: speed over the root of leg length, as for real animals. */
  trot: number; gallop: number;
  /** How much the back bends in the gallop, and how much the shoulders roll at a walk. */
  flex: number; roll: number;
  /** Goes on its hind legs alone: birds. The front ones are nowhere to be seen and keep out of the count. */
  two?: boolean;
  /** Hind feet leave and land together, and so do the front ones: toads and hares. Set `gallop` next to 0 with it. */
  hop?: boolean;
}
const DEFAULT: BeastStyle = { trot: 0.85, gallop: 1.5, flex: 1, roll: 1 };

const smooth = (a: number, b: number, x: number): number => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
const lerp = (a: number, b: number, t: number): number => a + (b - a) * t;
const TAU = Math.PI * 2;

/** Touchdown of each paw as a share of the cycle: hind right, hind left, fore right, fore left. */
const WALK = [0.5, 0, 0.75, 0.25], TROT = [0.5, 0, 1, 0.5], GALLOP = [0.13, 0, 0.6, 0.45], RUN = [0.5, 0, 1, 0.5], HOP = [0.02, 0, 0.55, 0.53];
/** Folds back when lifted: hind heel, front wrist. */
const FOLD = [1.0, 1.0, 1.45, 1.45];

const E = new THREE.Euler(0, 0, 0, 'YXZ'), v = new THREE.Vector3();
const qa = new THREE.Quaternion(), qb = new THREE.Quaternion(), qRib = new THREE.Quaternion(), qShank = new THREE.Quaternion(), qPaw = new THREE.Quaternion(), qPad = new THREE.Quaternion();
const IDENT = new THREE.Quaternion(), pRib = new THREE.Vector3(), top = new THREE.Vector3(), paw = new THREE.Vector3();

/** `front` names other bones for the front legs, shoulder blade first and in a row, for bodies that need the arms for something else. */
export function beastMotor(rig: Rig, inst: SkeletonInstance, set: AnimSet, seed: number, fore?: { padR: number; padL: number }): Motor {
  const plan = rig.spec.plan as BeastPlan, st = set.beast ?? DEFAULT, gait = newGait(), { bones } = inst;
  const L = (legTop(plan.hind) + legTop(plan.fore)) / 2, half = (plan.fore.z - plan.hind.z) / 2;
  const legs = [
    { l: plan.hind, d: -1, bone: B.legR, toe: rig.index.toeR!, ch: CH.fRx, pad: -1 }, { l: plan.hind, d: 1, bone: B.legL, toe: rig.index.toeL!, ch: CH.fLx, pad: -1 },
    { l: plan.fore, d: -1, bone: (fore?.padR ?? B.padR) + 1, toe: rig.index.toeFR!, ch: CH.rx, pad: fore?.padR ?? B.padR }, { l: plan.fore, d: 1, bone: (fore?.padL ?? B.padL) + 1, toe: rig.index.toeFL!, ch: CH.lx, pad: fore?.padL ?? B.padL },
  ];
  /** What the gait wants of each leg this frame: pastern angle, paw roll, how far through its stride (-1 ahead … 1 behind). */
  const bend = new Float32Array(4), roll = new Float32Array(4), last = new Float32Array(4);
  let trot = 0, run = 0, spin = 0, yaw = NaN, crouch = 0;

  const paws = (p: Pose, speed: number, w: number, fwd: number): void => {
    const pace = Math.max(speed, Math.abs(spin) * half, 0.2), v0 = pace / Math.sqrt(9.8 * L);
    const cycle = L * set.gait.stride * gait.step * (1.3 + 0.85 * v0);
    // A leg reaches about its own length over one stance; past that it leaves the ground sooner.
    const duty = Math.min(lerp(lerp(0.64, 0.5, trot), 0.32, run), (L * (0.92 + 0.12 * run)) / cycle), held = (duty * cycle) / pace;
    const lift = L * set.gait.lift * (0.13 + 0.05 * trot + 0.1 * run);
    for (let i = 0; i < 4; i++) {
      const g = legs[i]!, off = lerp(lerp(WALK[i]!, TROT[i]!, trot), (st.two ? RUN : st.hop ? HOP : GALLOP)[i]!, run), ph = (gait.phase + 1 - (off % 1)) % 1;
      if (ph < last[i]! - 0.5 && i > 1 && w > 0.3) gait.steps++;
      last[i] = ph;
      // How the ground under this paw moves, turning on the spot included.
      const gx = gait.dirX * speed + spin * g.l.z, gz = gait.dirZ * speed - spin * g.d * (g.l.x + (g.l.out ?? 0));
      let along: number, up = 0, b = 0, r = 0;
      if (ph < duty) {
        const u = ph / duty;
        along = 0.5 - u;
        b = 0.18 - 0.75 * smooth(0.45, 1, u); r = 0.7 * smooth(0.72, 1, u);
      } else {
        const u = (ph - duty) / (1 - duty), e = u * u * (3 - 2 * u) + 0.1 * Math.sin(Math.PI * u) * u;
        along = e - 0.5;
        up = lift * Math.sin(Math.PI * u ** 0.85);
        b = lerp(-0.57, 0.18, smooth(0.35, 1, u)) - FOLD[i]! * (0.45 + 0.55 * run) * Math.sin(Math.PI * Math.min(1, u * 1.25)) ** 1.3;
        r = 0.7 * (1 - smooth(0, 0.5, u)) + 0.55 * Math.sin(Math.PI * Math.min(1, u * 1.3));
      }
      // At a run the hind paws land under the belly and the front ones reach out ahead.
      const shift = run * L * (i < 2 ? 0.1 : 0.06) * fwd;
      p[g.ch] = p[g.ch]! * (1 - w) + (gx * held * along - g.d * g.l.x * 0.25 * run) * w;
      p[g.ch + 1] = p[g.ch + 1]! + up * w;
      p[g.ch + 2] = p[g.ch + 2]! * (1 - w) + (gz * held * along + shift) * w;
      bend[i] = b * w * fwd; roll[i] = r * w * fwd;
    }
  };

  const leg = (i: number, p: Pose, qBody: THREE.Quaternion): void => {
    const g = legs[i]!, { l } = g, t = g.bone;
    // `top` is the hip or shoulder, `paw` where the ball of the foot has to be.
    const lean = l.lean + bend[i]! + (i > 1 ? p[g.ch + 4]! : p[g.ch + 3]!);
    from.copy(top);
    to.set(paw.x, paw.y + Math.cos(lean) * l.c, paw.z - Math.sin(lean) * l.c);
    // Knees forward, elbows back; both a little outward so they clear the ribs.
    const s = l.splay ?? 0;
    front.set(g.d * (i > 1 ? -0.1 - s : 0.16 + s), 0.1 + s * (i > 1 ? -0.5 : 0.4), 1 - 0.85 * s).applyQuaternion(qBody);
    twoBone(l.a, l.b, i > 1 ? -1 : 1, qa, qb);
    let q = qBody;
    if (g.pad >= 0) {
      // The shoulder blade follows a third of the way; more and the muscle tears off the ribs.
      qPad.copy(qBody).invert().multiply(qa);
      bones[g.pad]!.quaternion.slerpQuaternions(IDENT, qPad, 0.34);
      q = qPad.copy(qBody).multiply(bones[g.pad]!.quaternion);
    }
    bones[t]!.quaternion.copy(q).invert().multiply(qa);
    bones[t + 1]!.quaternion.copy(qa).invert().multiply(qb);
    // The lowest link is aimed at where the paw really is, so a leg stretched to its limit bends at the paw, not off the ground.
    qShank.setFromEuler(E.set(-lean, 0, 0));
    bones[t + 2]!.quaternion.copy(qb).invert().multiply(qShank);
    qPaw.setFromEuler(E.set(roll[i]! + p[CH.limp]! * 0.5, 0, 0));
    bones[g.toe]!.quaternion.copy(qShank).invert().multiply(qPaw);
  };

  return {
    gait,
    breathe(p, time, r) {
      const still = 1 - gait.w, rate = set.idle.rate, br = Math.sin(time * rate), b = set.idle.breath * (1 + 0.5 * r) * (0.4 + 0.6 * still), look = set.idle.sway * still * (1 - r * 0.75);
      p[CH.hipY] = p[CH.hipY]! + br * 0.007 * b; p[CH.spRx] = p[CH.spRx]! - br * 0.014 * b; p[CH.chRx] = p[CH.chRx]! + Math.sin(time * rate - 0.8) * 0.022 * b;
      p[CH.hdRx] = p[CH.hdRx]! + Math.sin(time * rate - 1.3) * 0.02 * b;
      const n = Math.sin(time * 0.43 + seed * 1.7) + Math.sin(time * 0.71 + seed);
      p[CH.chRy] = p[CH.chRy]! + n * 0.13 * look; p[CH.hdRy] = p[CH.hdRy]! + (n * 0.12 + Math.sin(time * 1.3 + seed) * 0.05) * look;
      p[CH.hdRz] = p[CH.hdRz]! + Math.sin(time * 0.57 + seed) * 0.07 * look;
      p[CH.hipX] = p[CH.hipX]! + Math.sin(time * 0.5 + seed) * 0.018 * look; p[CH.hipRz] = p[CH.hipRz]! + Math.sin(time * 0.5 + seed) * 0.02 * look;
    },
    walk(p, dt, speed, m: Ground) {
      if (Number.isNaN(yaw)) yaw = m.yaw;
      let dy = m.yaw - yaw;
      while (dy > Math.PI) dy -= TAU;
      while (dy < -Math.PI) dy += TAU;
      yaw = m.yaw;
      // Heard about it on a slow tick? Then it did not happen in one frame either.
      if (dt > 0) spin += (THREE.MathUtils.clamp(dy / dt, -7, 7) - spin) * (1 - Math.exp(-dt * 9));
      const k = 1 - Math.exp(-dt * 12);
      if (speed > 0.15) { gait.dirX += (Math.sin(m.moveAngle) - gait.dirX) * k; gait.dirZ += (Math.cos(m.moveAngle) - gait.dirZ) * k; }
      const turnPace = Math.abs(spin) * half, pace = Math.max(speed, turnPace), on = m.grounded && (speed > 0.15 || turnPace > 0.3) ? 1 : 0;
      gait.w += (on - gait.w) * (1 - Math.exp(-dt * (on ? 16 : 10)));
      if (gait.w < 0.002 && !on) { gait.w = 0; gait.phase = 0; last.fill(0); }
      const w = gait.w, v0 = pace / Math.sqrt(9.8 * L);
      trot += (smooth(st.trot * 0.85, st.trot * 1.2, v0) - trot) * k; run += (smooth(st.gallop * 0.85, st.gallop * 1.25, v0) - run) * k;
      gait.run = run;
      gait.phase = (gait.phase + (pace / (L * set.gait.stride * gait.step * (1.3 + 0.85 * v0))) * dt) % 1;
      const fwd = gait.dirZ < -0.3 ? -1 : 1;
      paws(p, speed, w, fwd);

      const ph = gait.phase * TAU, walk = 1 - run, bob = set.gait.bob * L;
      // Gallop: hindquarters push (0.2), front reaches, front lands (0.55), everything gathers under the belly (0.92).
      const gather = Math.cos(ph - 0.92 * TAU), pitch = Math.cos(ph - 0.24 * TAU), beat = Math.cos(2 * ph - 0.5), f = st.two ? 0 : st.flex * run * w;
      p[CH.hipY] = p[CH.hipY]! + w * (bob * (0.35 * walk * beat * (0.4 + 0.6 * trot) + run * (st.two ? 0.9 * Math.cos(2 * ph - 1.2) : 0.75 * gather + 0.35 * Math.cos(2 * (ph - 0.42 * TAU)))) - L * (0.02 + 0.03 * run));
      p[CH.hipRx] = p[CH.hipRx]! - f * (0.13 * gather + 0.1 * pitch);
      p[CH.spRx] = p[CH.spRx]! + f * (0.26 * gather - 0.02);
      p[CH.chRx] = p[CH.chRx]! + f * (-0.08 - 0.12 * gather + 0.1 * pitch) + w * set.gait.lean * smooth(0.4, 2.2, v0);
      p[CH.hdRx] = p[CH.hdRx]! + f * (0.1 - 0.1 * gather - 0.04 * pitch) - w * set.gait.lean * 0.8 * smooth(0.4, 2.2, v0);
      // Walk: hips and shoulders roll over whichever leg carries, half a beat apart; the head nods once per step.
      const s = Math.sin(ph), c = Math.sin(ph - 0.25 * TAU), rw = w * walk * st.roll;
      p[CH.hipRz] = p[CH.hipRz]! + s * 0.05 * rw; p[CH.spRz] = p[CH.spRz]! - (s * 0.05 - c * 0.045) * rw;
      p[CH.hipRy] = p[CH.hipRy]! + c * 0.045 * rw; p[CH.spRy] = p[CH.spRy]! - c * 0.09 * rw; p[CH.chRy] = p[CH.chRy]! + c * 0.05 * rw;
      p[CH.hipX] = p[CH.hipX]! + s * L * 0.018 * rw;
      p[CH.chRx] = p[CH.chRx]! + beat * 0.035 * rw * (1 - trot * 0.5); p[CH.hdRx] = p[CH.hdRx]! - beat * 0.02 * rw;
      // Into the turn: the body banks, the neck looks where it is going.
      const bank = THREE.MathUtils.clamp(spin * Math.min(1, speed * 0.16), -2.4, 2.4) * w;
      p[CH.hipRz] = p[CH.hipRz]! - bank * 0.07; p[CH.spRy] = p[CH.spRy]! + spin * 0.035 * w; p[CH.chRy] = p[CH.chRy]! + spin * 0.06 * w; p[CH.hdRy] = p[CH.hdRy]! + spin * 0.05 * w;
      crouch = p[CH.hipY]!;
    },
    air(p, a, up) {
      // Stretched like a thrown spear on the way up, everything reaching for the ground on the way down.
      const rise = up * 2 - 1;
      p[CH.hipRx] = p[CH.hipRx]! - a * 0.38 * rise; p[CH.chRx] = p[CH.chRx]! + a * 0.22 * rise; p[CH.spRx] = p[CH.spRx]! + a * 0.1 * (1 - up);
      p[CH.plant] = p[CH.plant]! * (1 - a);
      for (const c of [CH.rx, CH.lx]) { p[c + 1] = p[c + 1]! + a * L * (0.2 + 0.1 * up); p[c + 2] = p[c + 2]! + a * L * (0.36 + 0.1 * up); }
      p[CH.fRy] = p[CH.fRy]! + a * L * (0.2 + 0.05 * up); p[CH.fLy] = p[CH.fLy]! + a * L * (0.17 + 0.05 * up);
      p[CH.fRz] = p[CH.fRz]! + a * L * (0.3 - 0.95 * up); p[CH.fLz] = p[CH.fLz]! + a * L * (0.24 - 0.95 * up);
      p[CH.fRp] = p[CH.fRp]! - a * 0.9 * up; p[CH.fLp] = p[CH.fLp]! - a * 0.9 * up;
    },
    flinch(p, e, back, side) {
      const eb = e * back;
      p[CH.hipZ] = p[CH.hipZ]! - 0.1 * eb; p[CH.hipY] = p[CH.hipY]! - 0.05 * e;
      p[CH.spRx] = p[CH.spRx]! - 0.1 * eb; p[CH.spRy] = p[CH.spRy]! + 0.16 * e * side; p[CH.spRz] = p[CH.spRz]! + 0.12 * e * side;
      p[CH.chRx] = p[CH.chRx]! - 0.32 * eb; p[CH.chRy] = p[CH.chRy]! + 0.4 * e * side; p[CH.hdRx] = p[CH.hdRx]! + 0.3 * eb; p[CH.hdRz] = p[CH.hdRz]! + 0.35 * e * side; p[CH.jaw] = p[CH.jaw]! + 0.35 * e;
    },
    stun(p, w, time) {
      const s = Math.sin(time * 4.6), c = Math.cos(time * 4.6);
      p[CH.hipY] = p[CH.hipY]! - 0.05 * L * w; p[CH.hipX] = p[CH.hipX]! + s * 0.05 * w; p[CH.hipRz] = p[CH.hipRz]! - s * 0.08 * w;
      p[CH.rx] = p[CH.rx]! - 0.08 * w; p[CH.lx] = p[CH.lx]! + 0.08 * w;
      p[CH.chRx] = p[CH.chRx]! + (0.35 + c * 0.12) * w; p[CH.hdRz] = p[CH.hdRz]! + s * 0.34 * w; p[CH.hdRy] = p[CH.hdRy]! + c * 0.22 * w; p[CH.jaw] = p[CH.jaw]! + 0.3 * w;
    },
    spring(p, x) {
      p[CH.hipY] = p[CH.hipY]! + Math.max(-0.42, x * 1.2) * L; p[CH.chRx] = p[CH.chRx]! - Math.min(0, x) * 0.9; p[CH.squash] = p[CH.squash]! + x * 0.25;
    },
    solve(p) {
      const root = bones[B.root]!, sq = 1 + p[CH.squash]!, w = 1 / Math.sqrt(sq);
      root.position.set(p[CH.rootX]!, p[CH.rootY]!, p[CH.rootZ]!); root.scale.set(w, sq, w);
      root.quaternion.setFromEuler(E.set(p[CH.rootRx]!, p[CH.rootRy]!, p[CH.rootRz]!));
      const hips = bones[B.hips]!, rib = bones[B.spine]!;
      hips.position.set(p[CH.hipX]!, plan.hips[0] + p[CH.hipY]!, plan.hips[1] + p[CH.hipZ]!);
      hips.quaternion.setFromEuler(E.set(p[CH.hipRx]!, p[CH.hipRy]!, p[CH.hipRz]!));
      rib.quaternion.setFromEuler(E.set(p[CH.spRx]!, p[CH.spRy]!, p[CH.spRz]!));
      bones[B.chest]!.quaternion.setFromEuler(E.set(p[CH.chRx]!, p[CH.chRy]!, p[CH.chRz]!));
      bones[B.head]!.quaternion.setFromEuler(E.set(p[CH.hdRx]!, p[CH.hdRy]!, p[CH.hdRz]!));
      qRib.copy(hips.quaternion).multiply(rib.quaternion);
      pRib.copy(rib.position).applyQuaternion(hips.quaternion).add(hips.position);

      const plant = Math.min(1, Math.max(0, p[CH.plant]!));
      for (let i = 0; i < 4; i++) {
        const g = legs[i]!, { l } = g, x = g.d * l.x, px = x + g.d * (l.out ?? 0), fore = i > 1;
        if (fore) {
          top.set(x, legTop(l) - plan.spine[0], l.z - plan.spine[1]);
          // The blade slides over the ribs with the stride: that is what makes a prowl a prowl.
          top.z += p[g.ch + 2]! * 0.12 * plant;
          bones[g.pad]!.position.copy(top);
          top.applyQuaternion(qRib).add(pRib);
        } else top.set(x, legTop(l) - plan.hips[0], l.z - plan.hips[1]).applyQuaternion(hips.quaternion).add(hips.position);
        paw.set(px + p[g.ch]!, l.ball + p[g.ch + 1]!, l.z + p[g.ch + 2]!);
        if (fore && plant < 1) {
          // Free: hanging from the ribs as they stand, lifted by however far the stance had sunk.
          v.set(px + p[g.ch]!, l.ball + p[g.ch + 1]! - crouch - plan.spine[0], l.z + p[g.ch + 2]! - plan.spine[1]).applyQuaternion(qRib).add(pRib);
          paw.lerp(v, 1 - plant);
        }
        leg(i, p, fore ? qRib : hips.quaternion);
      }
    },
  };
}
