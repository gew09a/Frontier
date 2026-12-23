import * as THREE from 'three';
import type { AnimSet } from '../animator.ts';
import { CH, type Pose } from '../channels.ts';
import { beastMotor } from '../motors/beast.ts';
import type { Ground, Motor } from '../motors/motor.ts';
import { B, type Rig, type SkeletonInstance } from '../rig.ts';
import { createTail, layNeck, solveNeck } from './chain.ts';
import { SIDES } from './plan.ts';
import { createWing, newWingPose } from './spread.ts';
import type { FlightStyle } from './style.ts';

/**
 * Things with wings. On the ground they are beasts and walk like them; in the air the wings decide.
 * A beat is one turn of `phase`: down from 0 to PI, up from there. Everything else is late against
 * it: the elbow, the wrist, the fingers, the body that is lifted by it, and the tail.
 *
 * How hard it rows follows from what it does: hard on the spot and uphill, now and then in level
 * flight, not at all downhill.
 */
const TAU = Math.PI * 2;
const clamp = THREE.MathUtils.clamp;
const smooth = (a: number, b: number, x: number): number => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
const at = new THREE.Vector3(), acc = new THREE.Quaternion(), wrist = new THREE.Vector3();
const add = (p: Pose, c: number, v: number): void => { p[c] = p[c]! + v; };

export interface WingedMotor extends Motor {
  /** For whoever sits on it: leaning, and how strong the last beat was. */
  readonly flight: { fly: number; bank: number; pitch: number; row: number; beat: number; beats: number };
}

export function wingedMotor(rig: Rig, inst: SkeletonInstance, set: AnimSet, seed: number, scale: number): WingedMotor {
  const plan = rig.spec.plan as { flyer: import('./plan.ts').FlyerPlan } & import('../plans.ts').BeastPlan, st = set.flight as FlightStyle, legs = beastMotor(rig, inst, set, seed), { flyer } = plan, { bones } = inst;
  const neck: number[] = [B.chest];
  for (let i = 1; rig.index[`n${i}`] !== undefined; i++) neck.push(rig.index[`n${i}`]!);
  const tail = createTail(rig, inst, st, flyer.tail[flyer.tail.length - 1]!, seed);
  const wings = SIDES.map(([d, n]) => ({ d, pose: newWingPose(), wing: createWing(rig, inst, flyer.wing, st, d), arm: [B[`pad${n}`], B[`arm${n}`], B[`fore${n}`], B[`hand${n}`]] }));
  const flight = { fly: st.aloft === undefined ? 0 : 1, bank: 0, pitch: 0, row: st.aloft === undefined ? 0 : 1, beat: (seed % 63) / 10, beats: 0 };
  const ground: Ground = { speed: 0, moveAngle: 0, grounded: true, vy: 0, yaw: 0 };
  const slow = 1 / Math.sqrt(scale), [cy, cz] = st.centre;
  let clock = 0, yaw = NaN, spin = 0, pace = 0, climb = 0, hover = 1, dive = 0, launch = 9, wasUp = false, rest = 0, dead = 0, look = 0, asked = 0;
  const move = { dt: 0, time: 0, spin: 0, stride: 0, beat: 0, row: 0, fly: 0, dead: 0, vy: 0 };

  const air = (p: Pose, dt: number, m: Ground): void => {
    const up = (m.flying ?? false) || st.aloft !== undefined, f = flight;
    if (up && !wasUp) { launch = 0; f.beat = 5.6; f.row = 1; }
    if (up !== wasUp) wasUp = up;
    launch += dt;
    f.fly = clamp(f.fly + (up ? dt / 0.5 : -dt / 0.55), 0, 1);
    if (Number.isNaN(yaw)) yaw = m.yaw;
    let dy = m.yaw - yaw;
    while (dy > Math.PI) dy -= TAU;
    while (dy < -Math.PI) dy += TAU;
    yaw = m.yaw;
    if (dt > 0) spin += (clamp(dy / dt, -4, 4) - spin) * (1 - Math.exp(-dt * 6));
    const k = 1 - Math.exp(-dt * 3.2);
    pace += (m.speed - pace) * k; climb += (m.vy * (up ? 1 : 0) - climb) * k;
    const w = f.fly;
    // A clip may ask for wings without leaving the ground: then they beat, and the clip does the rest.
    if (w < 0.001 && asked < 0.001) { hover = 1; return; }
    const g = st.glide;
    hover += (1 - smooth(0.12 * g, 0.55 * g, pace) - hover) * k;
    dive += (smooth(0.12 * g, 0.6 * g, -climb) * (1 - hover) - dive) * k;
    // Level and fast it rows a few beats and then lies on the air for a while; no two of them in step.
    rest += dt;
    const lazy = smooth(0.45 * g, 1.1 * g, pace), want = Math.max(hover, asked, smooth(0.04 * g, 0.3 * g, climb), launch < 1.6 ? 1 : 0, (1 - lazy) * 0.75, Math.sin(rest * 0.92 * slow + seed) > 0.25 ? 0.62 : 0.0) * (1 - dive);
    f.row += (want - f.row) * (1 - Math.exp(-dt * (want > f.row ? 3.2 : 1.7)));
    const before = f.beat % TAU;
    f.beat += dt * TAU * st.rate * slow * (0.72 + 0.3 * hover + 0.22 * smooth(0, 0.3 * g, climb)) * (0.35 + 0.65 * smooth(0, 0.35, f.row));
    // Half way down is when it is heard.
    if (f.row > 0.25 && before < 1.1 && f.beat % TAU >= 1.1) f.beats++;
    if (f.beat > TAU * 64) f.beat -= TAU * 64;

    // The body: stands on its tail to hover, lies down to travel, leans into every turn.
    const path = Math.atan2(climb, Math.max(2, pace)), lean = clamp(-spin * (0.16 + 0.55 * smooth(0.1 * g, g, pace)), -0.95, 0.95);
    f.pitch += (-st.rear * hover * (st.aloft === undefined ? 1 : 0.6) - path * (path < 0 ? 1.2 : 0.8) * (1 - hover) - f.pitch) * (1 - Math.exp(-dt * 3.5));
    f.bank += (lean - f.bank) * (1 - Math.exp(-dt * 3.2));
    const b = f.beat, rx = f.pitch * w - 0.035 * f.row * Math.sin(b - 0.3) * w, rz = f.bank * w;
    add(p, CH.rootRx, rx); add(p, CH.rootRz, rz);
    // Turned about its middle, not about the ground it left.
    add(p, CH.rootX, cy * Math.sin(rz)); add(p, CH.rootY, cy - cy * Math.cos(rz) * Math.cos(rx) + cz * Math.sin(rx)); add(p, CH.rootZ, cz - cz * Math.cos(rx) - cy * Math.cos(rz) * Math.sin(rx));
    add(p, CH.rootY, (-st.heave * f.row * Math.cos(b - 0.45) + st.heave * 0.35 * (1 - f.row) * Math.sin(clock * 0.8)) * w + (st.aloft ?? 0) * f.fly);
    // The head stays level and looks where the turn is going.
    look += (clamp(spin * 0.35, -0.7, 0.7) - look) * k;
    add(p, CH.chRx, (-rx * 0.62 + 0.03 * f.row * Math.sin(b - 0.9)) * w + (0.05 * hover - 0.1 * (1 - hover)) * w); add(p, CH.hdRx, -rx * 0.4 * w); add(p, CH.chRy, look * w); add(p, CH.hdRy, look * 0.4 * w); add(p, CH.hdRz, -rz * 0.55 * w); add(p, CH.chRz, -rz * 0.2 * w);
    p[CH.neckS] = p[CH.neckS]! * (1 - 0.55 * w * (1 - hover));
    // Legs: pushed off, then folded under or trailed behind.
    const push = launch < 0.5 ? 1 - launch / 0.5 : 0, L = plan.hind.a + plan.hind.b + plan.hind.c, t = (1 - st.dangle * hover) * (1 - push) * w, reachDown = smooth(0.5, 3, -climb) * hover * w;
    for (let i = 0; i < 2; i++) {
      const c = i ? CH.fLx : CH.fRx, o = i * 0.7, sway = 0.03 * Math.sin(b - 1.2 - o);
      p[c] = p[c]! * (1 - 0.35 * w); add(p, c + 1, L * (st.tuck[0] * t + 0.06 * w + sway * w - 0.18 * reachDown)); add(p, c + 2, L * (st.tuck[1] * t + (0.02 - 0.1 * o) * w + 0.3 * reachDown)); add(p, c + 3, -1.25 * t - 0.25 * w + 0.6 * reachDown);
    }
    p[CH.plant] = p[CH.plant]! * (1 - w);
    if (!flyer.wing.walks) for (let c = CH.rx; c <= CH.lx; c += CH.lx - CH.rx) { add(p, c + 1, L * 0.34 * t); add(p, c + 2, -L * 0.12 * t); add(p, c + 4, -0.9 * t); }
  };

  return {
    gait: legs.gait, flight,
    breathe(p, time, r) { clock = time; legs.breathe(p, time, r); },
    walk(p, dt, speed, m) {
      dead = 0;
      ground.speed = m.speed; ground.moveAngle = m.moveAngle; ground.vy = m.vy; ground.yaw = m.yaw;
      ground.grounded = m.grounded && !m.flying && st.aloft === undefined;
      legs.walk(p, dt, ground.grounded ? speed : 0, ground);
      air(p, dt, m);
      const fly = Math.max(flight.fly, asked);
      move.dt = dt; move.time = clock; move.spin = legs.gait.w > 0.05 || fly > 0.05 ? spin : spin * 0.6; move.stride = Math.sin(legs.gait.phase * TAU) * legs.gait.w; move.beat = flight.beat; move.row = flight.row * fly; move.fly = fly; move.dead = 0; move.vy = climb;
      tail.step(p, move);
    },
    air(p, a, up) { if (st.aloft === undefined) legs.air(p, a * (1 - flight.fly), up); },
    flinch(p, e, back, side) { legs.flinch(p, e, back, side); add(p, CH.wFold, -0.22 * e); add(p, CH.wUp, 0.25 * e); add(p, CH.wUpD, 0.2 * e * side); },
    stun(p, w, time) { legs.stun(p, w, time); add(p, CH.wFold, (-0.25 + 0.05 * Math.sin(time * 3)) * w * (1 - flight.fly)); add(p, CH.wUp, -0.25 * w); },
    spring(p, x) { legs.spring(p, x); add(p, CH.wFold, Math.min(0, x) * 1.6); add(p, CH.wUp, -x * 1.5); },
    lie(p, dt) {
      // Nothing holds it up any more: wings and tail go where the fall leaves them.
      dead = Math.min(1, dead + dt * 2.2);
      flight.fly = Math.max(0, flight.fly - dt * 2.5); flight.row *= Math.exp(-dt * 4);
      move.dt = dt; move.dead = dead; move.fly = flight.fly; move.row = 0; move.spin = 0; move.stride = 0;
      tail.step(p, move);
    },
    solve(p) {
      legs.solve(p);
      solveNeck(inst, neck, p);
      const down = smooth(0.3, 1, p[CH.limp]!);
      if (down > 0 && neck.length > 1) layNeck(rig, inst, neck, st.girth[0] * 1.05, st.girth[0] * 0.66, down);
      asked = clamp(p[CH.fly]!, 0, 1);
      const fly = Math.max(flight.fly, asked), w = smooth(0, 1, fly), { row, beat: b } = flight, rowing = row * w;
      tail.solve(fly);
      // Down in a little less time than up: the stroke that carries is the strong one.
      const ph = b + 0.22 * Math.sin(b), c = Math.cos(ph), s = Math.sin(ph), rise = Math.max(0, -Math.sin(ph - 0.25));
      const a = st.amp * (0.62 + 0.38 * hover) * rowing;
      for (const { d, pose, wing, arm } of wings) {
        const own = p[CH.wUp]! + d * p[CH.wUpD]!;
        pose.fold = p[CH.wFold]! * (1 - w) + 0.02 * w + 0.38 * dive * w + d * p[CH.wFoldD]!;
        pose.up = own + a * c + (st.rise * (1 - 0.4 * row) - 0.12 * dive) * w + 0.035 * Math.sin(clock * 1.7 + d) * (1 - row) * w;
        pose.sweep = p[CH.wSweep]! + a * (0.32 * hover * -c + 0.06) - 0.35 * dive * w;
        pose.twist = p[CH.wTwist]! - 0.42 * a * s * (0.5 + 0.5 * hover) + 0.03 * w;
        pose.flex = rise * rowing * 0.75 + 0.3 * dive * w + 0.1 * (1 - row) * w * smooth(0.6, 1.6, pace / st.glide);
        pose.elbow = a * 0.42 * Math.sin(ph - 0.35) + 0.05 * w * (1 - row);
        pose.wrist = a * 0.62 * Math.sin(ph - 0.75) - 0.1 * w * (1 - row);
        pose.tip = a * 0.42 * Math.sin(ph - 1.15) + 0.12 * w * (1 - row);
        pose.cup = p[CH.wCup]!;
        if (flyer.wing.walks) {
          // Where its forefoot stands, seen from the ribs.
          at.set(0, 0, 0); acc.identity();
          for (const i of arm) { const j = bones[i]!; at.add(wrist.copy(j.position).applyQuaternion(acc)); acc.multiply(j.quaternion); }
          wing.solve(pose, at);
        } else wing.solve(pose, null);
      }
    },
  };
}
