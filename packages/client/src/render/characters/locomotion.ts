import { CH, type Pose, type PoseSpec } from './channels.ts';
import type { RigSpec } from './rig.ts';

/**
 * Ground locomotion. The stance foot travels backward at exactly the ground speed, so feet can not
 * skate: stride length and cadence are derived from speed, never the other way round.
 */
export interface GaitStyle {
  /** Stride multiplier; >1 long heavy steps, <1 quick patter. */
  stride: number;
  lift: number;
  bob: number;
  /** Forward lean at full speed (radians). */
  lean: number;
  twist: number;
  /** Side-to-side weight shift. */
  sway: number;
  /** Hand swing amplitude: main, off, and how much of it is vertical. */
  swingR: number; swingL: number; swingUp: number;
  /** Floats instead of stepping. */
  hover?: number;
  /** Hands are planted like front feet: rest position of the knuckles in root space. */
  quad?: { x: number; y: number; z: number };
}

const smooth = (a: number, b: number, x: number) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };

export interface GaitState {
  /** Touchdowns so far; audio can sync footsteps to it. */
  steps: number;
  phase: number; dirX: number; dirZ: number; w: number; run: number;
  /** Planted knuckles for quadrupeds, root space: right xyz, left xyz. */
  plant: Float32Array;
  /** Step length factor: below 1 the feet patter faster for the same ground speed. */
  step: number;
}
export const newGait = (): GaitState => ({ steps: 0, phase: 0, dirX: 0, dirZ: 1, w: 0, run: 0, plant: new Float32Array(6), step: 1 });

const foot = { along: 0, lift: 0, pitch: 0 };

/** One foot of the cycle. `travel` is the distance covered on the ground while planted. */
function footPath(p: number, duty: number, travel: number, lift: number, run: number): void {
  if (p < duty) {
    const u = p / duty;
    foot.along = travel * (0.5 - u);
    foot.lift = 0;
    // Heel strike → flat → toe-off.
    foot.pitch = u < 0.22 ? -0.38 * (1 - u / 0.22) : u > 0.55 ? 0.75 * smooth(0.55, 1, u) : 0;
  } else {
    const v = (p - duty) / (1 - duty);
    // Slight overshoot late in the swing, then pull back to match ground speed at touchdown.
    const e = v * v * (3 - 2 * v) + 0.1 * Math.sin(Math.PI * v) * v;
    foot.along = travel * (e - 0.5);
    const peak = Math.pow(v, 0.8 - 0.15 * run);
    foot.lift = lift * Math.sin(Math.PI * peak);
    foot.pitch = 0.75 * (1 - smooth(0, 0.35, v)) + 0.55 * run * Math.sin(Math.PI * Math.min(1, v * 1.5)) - 0.38 * smooth(0.6, 1, v);
  }
}

/** Advance the cycle and add leg + torso motion to `pose`. `speed` is in rig units (already divided by scale). */
export function applyGait(g: GaitState, s: RigSpec, st: GaitStyle, dt: number, speed: number, moveAngle: number, grounded: boolean, pose: Pose, runPose: PoseSpec): void {
  const leg = s.thigh + s.shin;
  // Turn the travel direction smoothly; a strafe flip should swing through, not pop.
  const k = 1 - Math.exp(-dt * 16);
  if (speed > 0.15) {
    g.dirX += (Math.sin(moveAngle) - g.dirX) * k;
    g.dirZ += (Math.cos(moveAngle) - g.dirZ) * k;
  }
  const target = speed > 0.15 && grounded ? 1 : 0;
  g.w += (target - g.w) * (1 - Math.exp(-dt * (target ? 18 : 13)));
  if (g.w < 0.002 && !target) { g.w = 0; g.phase = 0; }
  // Froude-like measure: how fast is this for legs this long?
  const v = speed / Math.sqrt(9.8 * leg);
  g.run += (smooth(0.75, 1.5, v) - g.run) * k;
  const run = g.run, w = g.w;

  const cycle = Math.max(0.35, leg * st.stride * g.step * (1.7 + 1.05 * v));
  const before = g.phase;
  g.phase = (g.phase + (speed / cycle) * dt) % 1;
  // Feet land at phase 0 (right) and 0.5 (left).
  if (target && (g.phase < before || (before < 0.5 && g.phase >= 0.5))) g.steps++;
  const duty = Math.min(0.62, (leg * (1.05 + 0.35 * run)) / cycle);
  const travel = cycle * duty;

  const dl = Math.sqrt(g.dirX * g.dirX + g.dirZ * g.dirZ) || 1, dx = g.dirX / dl, dz = g.dirZ / dl;
  // Hips face the way we run; past 90° they face away from it (backpedal) instead of spinning round.
  let face = Math.atan2(dx, dz);
  const back = Math.abs(face) > Math.PI * 0.55;
  if (back) face = face > 0 ? face - Math.PI : face + Math.PI;
  const turn = face * 0.62 * w, fwd = back ? -1 : 1;
  const c2 = Math.PI * 2;

  if (!st.hover) {
    const lift = leg * st.lift * (0.16 + 0.34 * run) * (back ? 0.7 : 1);
    for (let side = 0; side < 2; side++) {
      const o = side === 0 ? CH.fRx : CH.fLx;
      footPath((g.phase + side * 0.5) % 1, duty, travel, lift, run);
      // The planted foot replaces the stance offsets; narrow the track as speed rises.
      const track = (side === 0 ? 1 : -1) * s.hipW * 0.35 * run;
      pose[o] = pose[o]! * (1 - w) + (dx * foot.along + track) * w;
      pose[o + 1] = pose[o + 1]! + foot.lift * w;
      pose[o + 2] = pose[o + 2]! * (1 - w) + dz * foot.along * w;
      pose[o + 3] = pose[o + 3]! * (1 - w) + foot.pitch * fwd * (0.35 + 0.65 * Math.abs(dz)) * w;
      pose[o + 4] = pose[o + 4]! * (1 - w * 0.75) + turn;
    }
  }

  if (st.quad) {
    // Front limbs run a quarter cycle off the hind pair: a heavy four-beat walk.
    const lift = leg * st.lift * 0.42;
    for (let side = 0; side < 2; side++) {
      footPath((g.phase + 0.75 + side * 0.5) % 1, Math.min(0.68, duty + 0.06), travel, lift, 0);
      g.plant[side * 3] = (side === 0 ? -1 : 1) * st.quad.x + dx * foot.along * w;
      g.plant[side * 3 + 1] = st.quad.y + foot.lift * w;
      g.plant[side * 3 + 2] = st.quad.z + dz * foot.along * w;
    }
  }

  const ph = g.phase * c2;
  const R = Math.cos(ph), step = Math.cos(2 * (ph - Math.PI * duty));
  const bob = leg * st.bob;
  if (!st.hover) {
    // Run: lowest at mid-stance. Walk: highest there.
    pose[CH.hipY] = pose[CH.hipY]! + w * (bob * (0.35 * (1 - run) - 1.0 * run) * step - leg * (0.03 + 0.015 * run));
    // Straighten out of the combat crouch: a run on bent knees looks like sneaking.
    pose[CH.hipY] = pose[CH.hipY]! + Math.max(0, -pose[CH.hipY]! - leg * 0.1) * 0.6 * w * run;
    pose[CH.hipX] = pose[CH.hipX]! + w * -Math.sin(ph) * leg * 0.05 * st.sway * (1 - run * 0.4);
    pose[CH.hipRz] = pose[CH.hipRz]! - w * Math.sin(ph) * 0.07 * st.sway;
  } else {
    pose[CH.hipY] = pose[CH.hipY]! + Math.sin(ph) * 0.02 * w;
  }
  const lean = st.lean * smooth(0.2, 2.2, v) * w;
  pose[CH.hipRx] = pose[CH.hipRx]! + lean * dz * 0.35;
  pose[CH.spRx] = pose[CH.spRx]! + lean * dz * 0.5 + w * run * 0.05 * -step;
  pose[CH.chRx] = pose[CH.chRx]! + lean * dz * 0.35;
  pose[CH.hdRx] = pose[CH.hdRx]! - lean * dz * 0.95;
  pose[CH.hipRz] = pose[CH.hipRz]! - lean * dx * 0.5;
  pose[CH.chRz] = pose[CH.chRz]! - lean * dx * 0.3;
  const tw = st.twist * (0.45 + 0.55 * run) * w;
  pose[CH.hipRy] = pose[CH.hipRy]! + turn + R * tw * 0.55;
  pose[CH.spRy] = pose[CH.spRy]! - turn * 0.5 - R * tw * 0.7;
  pose[CH.chRy] = pose[CH.chRy]! - turn * 0.5 - R * tw * 0.8;
  pose[CH.hdRy] = pose[CH.hdRy]! + R * tw * 0.95;

  // Hands: ease toward the running carry, then counter-swing the legs.
  const hw = w * (0.35 + 0.65 * run);
  for (const name in runPose) {
    const c = CH[name as keyof typeof CH], val = runPose[name as keyof PoseSpec]!;
    if (c >= CH.rx) pose[c] = pose[c]! + (val - pose[c]!) * hw; else pose[c] = pose[c]! + val * hw;
  }
  const sw = w * (0.4 + 0.6 * run);
  pose[CH.rz] = pose[CH.rz]! - R * st.swingR * sw;
  pose[CH.lz] = pose[CH.lz]! + R * st.swingL * sw;
  pose[CH.ry] = pose[CH.ry]! + Math.max(0, -R) * st.swingUp * st.swingR * sw;
  pose[CH.ly] = pose[CH.ly]! + Math.max(0, R) * st.swingUp * st.swingL * sw;
}
