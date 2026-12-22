import type { CharacterAction } from '../../contracts.ts';
import { applyClip, clipWeight, CONTACT, poseDelta, type Clip } from './clip.ts';
import { CH, newPose, type Pose, type PoseSpec } from './channels.ts';
import { applyGait, newGait, type GaitStyle } from './locomotion.ts';
import type { Rig, SkeletonInstance } from './rig.ts';
import { newSecondary, updateSecondary, type SecondaryInput } from './secondary.ts';
import { solvePose } from './solve.ts';

/** Everything that makes a character move like itself. One per def; shared by all instances. */
export interface AnimSet {
  /** Standing around, weapon at ease. */
  relax: Pose;
  /** Combat stance. */
  ready: Pose;
  /** Hand carry and torso offsets blended in with running speed. */
  run: PoseSpec;
  gait: GaitStyle;
  /** Variants alternate on successive calls (right slash, left slash). */
  clips: Partial<Record<CharacterAction, readonly Clip[]>>;
  /** Sampled by cast progress, not time. */
  casts: Readonly<Record<string, Clip>>;
  death: Clip;
  idle: { breath: number; rate: number; sway: number };
  /** How much hits and landings throw the body around. Big things barely notice. */
  flinch: number;
}

export interface MotionInput { speed: number; moveAngle: number; grounded: boolean; vy: number; yaw: number }

export interface Animator {
  play(a: CharacterAction, ms?: number): void;
  /**
   * Play an action whose contact pose must land in `contactIn` seconds. The wind-up starts at once
   * at its own speed and waits at the top if there is time to spare, so a key press is answered
   * immediately whatever the latency; if time is short it is compressed. `raised` skips the
   * wind-up because a cast already did it.
   */
  strike(a: CharacterAction, contactIn: number, raised: boolean): void;
  /** Correct the time left until contact. Ignored once the blow has landed. */
  retime(contactIn: number): void;
  /** Drop the current action without a pop. */
  cancel(): void;
  /** Recoil. `push` is the direction of the blow relative to facing: PI = straight back. */
  hit(amount: number, push: number): void;
  /** True while a strike has not landed yet. */
  readonly winding: boolean;
  cast(kind: string | null, progress: number): void;
  combat(on: boolean): void;
  stun(on: boolean): void;
  /** Carrying something heavy: stoop, short of breath. */
  burden(on: boolean): void;
  /** Shorter, faster steps. The feet still never slide. */
  hurry(on: boolean): void;
  dead(on: boolean, instant: boolean): void;
  update(dt: number, m: MotionInput): void;
  /** 0..1, for glows. */
  readonly castLevel: number;
  readonly deadLevel: number;
  readonly footfalls: number;
}

const clamp01 = (x: number) => Math.min(1, Math.max(0, x));
const smooth = (x: number) => { const t = clamp01(x); return t * t * (3 - 2 * t); };

export function createAnimator(rig: Rig, inst: SkeletonInstance, set: AnimSet, scale: number, seed: number): Animator {
  const pose = newPose(), last = newPose(), offset = newPose();
  const gait = newGait(), sec = newSecondary(rig, seed);
  const secIn: SecondaryInput = { dt: 0, fwd: 0, side: 0, vy: 0, yaw: 0, dead: 0, cast: 0 };
  let time = (seed % 1000) * 0.013;
  gait.phase = 0;

  // Inertial blending: when the target pose jumps (new action, cast start/stop, death), remember
  // the difference and let it decay. Any state can interrupt any other without a pop or a delay.
  let blendT = 1, blendDur = 0.08, blendPending = false, fresh = true;
  const transition = (sec: number) => { if (fresh) return; blendPending = true; blendDur = sec; };

  let action: Clip | null = null, actionT = 0, actionDur = 1;
  /** Seconds until the strike pose must be on screen; negative = nobody is waiting for it. */
  let contactIn = -1;
  const counter: Partial<Record<CharacterAction, number>> = {};
  let castClip: Clip | null = null, castKind = '', castP = 0, castAge = 0, lastCastKind = '', sinceCast = 9, lastCastP = 0;
  let load = 0, loadOn = false;
  let ready = 0, readyTarget = 0, air = 0, stunW = 0, stunOn = false;
  let flinchT = 9, flinchSide = 1, flinchBack = 1, flinchAmp = 1;
  let landV = 0, landX = 0, wasGrounded = true, lastVy = 0;
  let deadOn = false, deadT = 0, castLevel = 0, deadLevel = 0;

  const clipFor = (a: CharacterAction): Clip | null => {
    const list = set.clips[a] ?? set.clips.attack;
    if (!list?.length) return null;
    const n = counter[a] ?? 0;
    counter[a] = n + 1;
    return list[n % list.length]!;
  };

  return {
    get castLevel() { return castLevel; },
    get deadLevel() { return deadLevel; },
    get winding() { return action !== null && contactIn >= 0 && actionT < CONTACT; },
    strike(a, time, raised) {
      if (deadOn) return;
      const c = clipFor(a);
      if (!c) return;
      action = c;
      actionDur = c.dur / 1000;
      actionT = raised ? Math.max(0, c.entry) : 0;
      contactIn = Math.max(0, time);
      transition(raised ? 0.05 : 0.065);
    },
    retime(time) { if (action && contactIn >= 0 && actionT < CONTACT) contactIn = Math.max(0, time); },
    cancel() { if (action) { action = null; contactIn = -1; transition(0.14); } },
    hit(amount, push) {
      if (deadOn) return;
      flinchT = 0; flinchAmp = Math.min(1.5, amount);
      flinchBack = -Math.cos(push);
      // Pure front or back hits still need some twist, or repeated blows look like a hinge.
      flinchSide = Math.abs(Math.sin(push)) > 0.35 ? Math.sign(Math.sin(push)) : -Math.sign(flinchSide);
    },
    get footfalls() { return set.gait.hover ? 0 : gait.steps; },
    play(a, ms) {
      if (deadOn) return;
      if (a === 'hit') { flinchT = 0; flinchSide = -flinchSide; flinchBack = 1; flinchAmp = ms ? Math.min(1.4, ms / 220) : 1; return; }
      if (a === 'attack2') { counter.attack = 1; a = 'attack'; }
      if (a === 'jump' && !set.clips.jump) { landV += 1.6; return; }
      const c = clipFor(a);
      if (!c) return;
      const follows = sinceCast < 0.2 && lastCastP > 0.85 && (lastCastKind === a || (lastCastKind === 'channel' && (a === 'throw' || a === 'shoot')));
      action = c;
      contactIn = -1;
      actionDur = Math.max(0.16, (ms ?? c.dur) / 1000);
      // Coming out of a finished wind-up the weapon is already up: go straight to the drop.
      actionT = follows ? Math.max(0, c.entry) : 0;
      transition(follows ? 0.05 : 0.065);
    },
    cast(kind, progress) {
      if (kind === null) {
        if (!castClip) return;
        lastCastKind = castKind; lastCastP = castP; sinceCast = 0;
        castClip = null;
        transition(0.13);
        // A finished cast always reads as released, even if nobody asks for an action.
        if (castP > 0.95 && !action && !deadOn) {
          const rel = set.clips[castKind as CharacterAction] ?? set.clips.throw;
          if (rel?.length) { action = rel[0]!; actionDur = action.dur / 1000; actionT = Math.max(0, action.entry); }
        }
        return;
      }
      castP = clamp01(progress);
      if (castClip && castKind === kind) return;
      castKind = kind; castAge = 0;
      castClip = set.casts[kind] ?? set.casts.channel ?? null;
      action = null;
      transition(0.12);
    },
    combat(on) { readyTarget = on ? 1 : 0; },
    stun(on) { if (on !== stunOn) { stunOn = on; if (on) { action = null; transition(0.1); } } },
    burden(on) { loadOn = on; },
    hurry(on) { gait.step = on ? 0.7 : 1; },
    dead(on, instant) {
      if (on === deadOn && !instant) return;
      deadOn = on;
      deadT = instant && on ? 60 : 0;
      action = null; castClip = null;
      if (instant) { fresh = true; blendT = 1; } else transition(on ? 0.1 : 0.25);
    },
    update(dt, m) {
      time += dt; sinceCast += dt;
      const speed = m.speed / scale;
      ready += (readyTarget - ready) * (1 - Math.exp(-dt * 9));

      // Landing squash: a spring kicked by fall speed.
      if (m.grounded && !wasGrounded) { landV -= Math.min(3.2, 0.9 + Math.abs(lastVy) * 0.26) * (0.4 + 0.6 * set.flinch); transition(0.07); }
      if (!m.grounded && wasGrounded) { landV += 1.5; transition(0.07); }
      wasGrounded = m.grounded; lastVy = m.vy;
      const h = Math.min(dt, 0.05);
      landV += (-landX * 340 - landV * 19) * h; landX += landV * h;

      // 1. Base stance.
      const r = smooth(ready);
      for (let i = 0; i < pose.length; i++) pose[i] = set.relax[i]! + (set.ready[i]! - set.relax[i]!) * r;

      if (deadOn) {
        deadT += dt;
        const t = clamp01((deadT * 1000) / set.death.dur);
        applyClip(set.death, t, 1, 1, pose);
        deadLevel = smooth(t * 1.4);
        castLevel = Math.max(0, castLevel - dt * 8);
      } else {
        deadLevel = 0;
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

        // 2. Legs and torso follow the ground.
        applyGait(gait, rig.spec, set.gait, dt, speed, m.moveAngle, m.grounded, pose, set.run);

        load += ((loadOn ? 1 : 0) - load) * (1 - Math.exp(-dt * 7));
        if (load > 0.01) {
          const heave = Math.sin(time * 3.1) * 0.02 * still;
          pose[CH.spRx] = pose[CH.spRx]! + (0.2 + heave) * load; pose[CH.chRx] = pose[CH.chRx]! + 0.1 * load; pose[CH.hdRx] = pose[CH.hdRx]! - 0.24 * load;
          pose[CH.hipY] = pose[CH.hipY]! - 0.045 * load; pose[CH.hipZ] = pose[CH.hipZ]! + 0.05 * load;
        }

        // 3. Air: knees tuck on the way up, legs reach for the ground on the way down.
        air += ((m.grounded ? 0 : 1) - air) * (1 - Math.exp(-dt * 20));
        if (air > 0.01 && !set.gait.hover) {
          const up = clamp01(0.5 + m.vy * 0.09), leg = rig.spec.thigh + rig.spec.shin, a = air * leg;
          pose[CH.fRy] = pose[CH.fRy]! + a * (0.2 + 0.28 * up); pose[CH.fLy] = pose[CH.fLy]! + a * (0.08 + 0.12 * up);
          pose[CH.fRz] = pose[CH.fRz]! + a * (0.32 * up - 0.02); pose[CH.fLz] = pose[CH.fLz]! - a * (0.42 * up + 0.1);
          pose[CH.fRp] = pose[CH.fRp]! + air * 0.35; pose[CH.fLp] = pose[CH.fLp]! + air * 0.8;
          pose[CH.spRx] = pose[CH.spRx]! + air * (0.16 - 0.12 * up); pose[CH.hdRx] = pose[CH.hdRx]! + air * (0.2 - 0.32 * up);
          pose[CH.ry] = pose[CH.ry]! + air * leg * 0.16; pose[CH.ly] = pose[CH.ly]! + air * leg * 0.2;
          pose[CH.lx] = pose[CH.lx]! + air * leg * 0.1; pose[CH.rx] = pose[CH.rx]! - air * leg * 0.08;
        }

        // 4. Cast pose, driven by progress so it always finishes on time.
        const lower = 1 - gait.w * 0.92;
        if (castClip) {
          castAge += dt;
          applyClip(castClip, castP, 1, lower, pose);
          const tr = castP * castP * smooth(castAge / 0.2), n = Math.sin(time * 41) * 0.6 + Math.sin(time * 67 + 1) * 0.4;
          pose[CH.chRy] = pose[CH.chRy]! + n * 0.016 * tr; pose[CH.ry] = pose[CH.ry]! + n * 0.007 * tr; pose[CH.ly] = pose[CH.ly]! - n * 0.007 * tr;
          castLevel += (0.35 + 0.65 * castP - castLevel) * (1 - Math.exp(-dt * 14));
        } else castLevel = Math.max(0, castLevel - dt * 6);

        // 5. One-shot action.
        if (action) {
          if (contactIn >= 0 && actionT < CONTACT) {
            const left = CONTACT - actionT;
            contactIn = Math.max(0, contactIn - dt);
            if (contactIn <= 0) { actionT = CONTACT; contactIn = -1; }
            // Too slow at its own speed: compress what is left.
            else if (left * actionDur >= contactIn) actionT += left * (dt / (contactIn + dt));
            // Time to spare: wind up normally, then hang at the top until it is time to drop.
            else if (actionT < action.entry) actionT = Math.min(action.entry, actionT + dt / actionDur);
          } else actionT += dt / actionDur;
          if (actionT >= 1) action = null;
          else applyClip(action, actionT, clipWeight(action, actionT), lower, pose);
        }

        // 6. Flinch rides on top of everything and never cancels it.
        flinchT += dt;
        if (flinchT < 0.45) {
          const e = (flinchT < 0.045 ? flinchT / 0.045 : Math.exp(-(flinchT - 0.045) * 9.5)) * set.flinch * flinchAmp;
          const eb = e * flinchBack;
          pose[CH.spRx] = pose[CH.spRx]! - 0.3 * eb; pose[CH.chRx] = pose[CH.chRx]! - 0.4 * eb; pose[CH.hdRx] = pose[CH.hdRx]! + 0.55 * eb;
          pose[CH.chRy] = pose[CH.chRy]! + 0.42 * e * flinchSide; pose[CH.chRz] = pose[CH.chRz]! + 0.16 * e * flinchSide; pose[CH.hdRy] = pose[CH.hdRy]! - 0.3 * e * flinchSide;
          pose[CH.hipZ] = pose[CH.hipZ]! - 0.13 * eb; pose[CH.hipY] = pose[CH.hipY]! - 0.07 * e;
          pose[CH.ry] = pose[CH.ry]! + 0.1 * e; pose[CH.ly] = pose[CH.ly]! + 0.13 * e; pose[CH.lz] = pose[CH.lz]! - 0.1 * e; pose[CH.rp] = pose[CH.rp]! - 0.35 * e;
        }

        // 7. Stun: knees soft, head rolling in circles, weapon arm sagging.
        stunW += ((stunOn ? 1 : 0) - stunW) * (1 - Math.exp(-dt * 12));
        if (stunW > 0.01) {
          const s = Math.sin(time * 5.2), c = Math.cos(time * 5.2), w = stunW;
          pose[CH.hipY] = pose[CH.hipY]! - 0.07 * w; pose[CH.hipX] = pose[CH.hipX]! + s * 0.05 * w; pose[CH.hipRz] = pose[CH.hipRz]! - s * 0.07 * w;
          pose[CH.spRx] = pose[CH.spRx]! + (0.2 + c * 0.06) * w; pose[CH.chRz] = pose[CH.chRz]! - s * 0.14 * w;
          pose[CH.hdRx] = pose[CH.hdRx]! + (0.28 + c * 0.2) * w; pose[CH.hdRz] = pose[CH.hdRz]! + s * 0.34 * w;
          pose[CH.ry] = pose[CH.ry]! - 0.1 * w; pose[CH.ly] = pose[CH.ly]! - 0.1 * w; pose[CH.rp] = pose[CH.rp]! + 0.5 * w * (1 - pose[CH.two]!);
        }

        // Landing/take-off spring: hips absorb it, the silhouette squashes a little.
        const leg = rig.spec.thigh + rig.spec.shin;
        pose[CH.hipY] = pose[CH.hipY]! + Math.max(-0.42, landX * 1.5) * leg;
        pose[CH.spRx] = pose[CH.spRx]! - Math.min(0, landX) * 1.1;
        pose[CH.squash] = pose[CH.squash]! + landX * 0.35;
      }

      if (blendPending) { poseDelta(last, pose, offset); blendT = 0; blendPending = false; }
      if (blendT < 1) {
        blendT = Math.min(1, blendT + dt / blendDur);
        const k = (1 - blendT) * (1 - blendT);
        for (let i = 0; i < pose.length; i++) pose[i] = pose[i]! + offset[i]! * k;
      }
      last.set(pose);
      fresh = false;

      solvePose(rig, inst, pose, set.gait.quad ? gait.plant : undefined);
      secIn.dt = dt; secIn.fwd = speed * Math.cos(m.moveAngle) * (m.grounded ? gait.w : 1); secIn.side = speed * Math.sin(m.moveAngle) * gait.w;
      secIn.vy = m.vy; secIn.yaw = m.yaw; secIn.dead = deadLevel; secIn.cast = castLevel;
      updateSecondary(rig, inst, sec, pose, secIn);
    },
  };
}
