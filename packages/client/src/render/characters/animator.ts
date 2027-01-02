import type { Doing, School } from '@frontier/shared';
import type { CharacterAction } from '../../contracts.ts';
import * as THREE from 'three';
import { applyClip, clipWeight, CONTACT, poseDelta, type Clip } from './clip.ts';
import { CH, newPose, type Pose, type PoseSpec } from './channels.ts';
import type { GaitStyle } from './locomotion.ts';
import { beastMotor, type BeastStyle } from './motors/beast.ts';
import { bipedMotor } from './motors/biped.ts';
import { crawlerMotor } from './motors/crawler.ts';
import { motorMore } from './motors/more.ts';
import type { Motor } from './motors/motor.ts';
import { B, type Rig, type SkeletonInstance } from './rig.ts';
import { workClip } from './clips/works.ts';
import { BEATS, pastimeClips } from './clips/pastimes.ts';
import { sitting, type RideMotion } from './clips/ride.ts';
import { createSwimmer } from './clips/swim.ts';
import { wingedMotor } from './wings/motor.ts';
import type { FlightStyle } from './wings/style.ts';
import { newSecondary, updateSecondary, type SecondaryInput } from './secondary.ts';

/** 'throw', or 'throw:fire' for the release of a fire cast alone: a rock and a powder keg are not thrown alike. */
export type ActionKey = CharacterAction | `${CharacterAction}:${School}`;

/** Everything that makes a character move like itself. One per def; shared by all instances. */
export interface AnimSet {
  /** Standing around, weapon at ease. */
  relax: Pose;
  /** Combat stance. */
  ready: Pose;
  /** Hand carry and torso offsets blended in with running speed. */
  run: PoseSpec;
  gait: GaitStyle;
  /** Four legs only: when it trots, when it gallops. */
  beast?: BeastStyle;
  /** People only: how they sit on a mount with these things in their hands. */
  saddle?: Pose;
  /** People only: where these things hang while they swim, right hand and left. Left out: they stay in the hand. */
  stowed?: { R?: Stowed; L?: Stowed };
  /** Wings only: how it flies. */
  flight?: FlightStyle;
  /** Variants alternate on successive calls (right slash, left slash). */
  clips: Partial<Record<ActionKey, readonly Clip[]>>;
  /** Sampled by cast progress, not time. Also looked up as 'kind:school' first. */
  casts: Readonly<Record<string, Clip>>;
  death: Clip;
  idle: { breath: number; rate: number; sway: number };
  /** How much hits and landings throw the body around. Big things barely notice. */
  flinch: number;
  /**
   * Small things it does when nobody bothers it: a sniff, a hammer blow, a look at the sky. One at
   * a time, `every` so many seconds (roughly), never while moving, casting or in a fight.
   */
  fidgets?: { clips: readonly Clip[]; every: number };
}

export interface MotionInput { speed: number; moveAngle: number; grounded: boolean; vy: number; yaw: number; /** On its wings; for bodies that have some. */ flying?: boolean; /** 0 on land, 1 swimming on the surface, 2 below it. */ swim?: number }

/** Where something hangs while both hands are at the swimming: place and bearing in the space of the chest. Its long side runs along +z. */
export interface Stowed { p: readonly [number, number, number]; /** Pitch, yaw, roll as for a grip. */ r: readonly [number, number, number] }

/** Crouched: so much of the leg the hips go down, and how much shorter the steps are. */
const LOW_LEG = 0.34, LOW_STEP = 0.72;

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
  cast(kind: string | null, progress: number, school?: School): void;
  combat(on: boolean): void;
  stun(on: boolean): void;
  /** Carrying something heavy: stoop, short of breath. */
  burden(on: boolean): void;
  /** Crouched, standing and going: nobody is to see him. */
  low(on: boolean): void;
  /** Busy with something while nobody disturbs it, over and over; null: just stands there. */
  busy(doing: Doing | null): void;
  /** Shorter, faster steps. The feet still never slide. */
  hurry(on: boolean): void;
  /** In the saddle: the pose, unless what is in the hands has one of its own (`AnimSet.saddle`), and what the mount is doing, read every frame. Null gets off again. */
  ride(pose: Pose | null, m?: RideMotion): void;
  /** Wings and what they do, for whoever sits between them. */
  readonly flight: RideMotion | null;
  /** Another weapon, another way to stand and strike. A blow already under way is finished as it began. `used`: which extra joints anything hangs from. */
  restyle(next: AnimSet, used: Uint8Array | null): void;
  dead(on: boolean, instant: boolean): void;
  update(dt: number, m: MotionInput): void;
  /** 0..1, for glows. */
  readonly castLevel: number;
  readonly deadLevel: number;
  readonly footfalls: number;
  /** Count of strokes while swimming. */
  readonly strokes: number;
  /** Count of loud moments in what it is busy with: hammer on iron, axe in wood. */
  readonly blows: number;
}

const NO_BEATS: readonly number[] = [];
const clamp01 = (x: number) => Math.min(1, Math.max(0, x));
const smooth = (x: number) => { const t = clamp01(x); return t * t * (3 - 2 * t); };

const onChest = new THREE.Quaternion(), handAt = new THREE.Vector3(), wanted = new THREE.Vector3(), wantedTurn = new THREE.Quaternion(), step = new THREE.Vector3(), bearing = new THREE.Euler(0, 0, 0, 'YXZ');
/** Takes what a hand holds to its place on the back, `w` of the way: said in the space of the chest, done in that of the hand it still belongs to. */
function stow(inst: SkeletonInstance, grip: number | undefined, pad: number, to: Stowed | undefined, w: number): void {
  if (grip === undefined) return;
  const g = inst.bones[grip]!;
  if (!to || w <= 0) { g.position.set(0, 0, 0); g.quaternion.identity(); return; }
  handAt.copy(inst.bones[pad + 1]!.position); onChest.identity();
  for (let i = pad + 1; i <= pad + 3; i++) { const b = inst.bones[i]!; if (i > pad + 1) handAt.add(step.copy(b.position).applyQuaternion(onChest)); onChest.multiply(b.quaternion); }
  onChest.invert();
  wanted.set(to.p[0], to.p[1], to.p[2]).sub(handAt).applyQuaternion(onChest);
  wantedTurn.setFromEuler(bearing.set(to.r[0], to.r[1], to.r[2], 'YXZ')).premultiply(onChest);
  g.position.set(0, 0, 0).lerp(wanted, w); g.quaternion.identity().slerp(wantedTurn, w);
}

export function createAnimator(rig: Rig, inst: SkeletonInstance, style: AnimSet, scale: number, seed: number): Animator {
  // One object for a lifetime: the motor holds on to it, and `restyle` changes what is in it.
  const set: AnimSet = { ...style };
  let current = style;
  const pose = newPose(), last = newPose(), offset = newPose();
  const motor: Motor = rig.spec.plan?.k === 'beast' ? rig.spec.plan.flyer ? wingedMotor(rig, inst, set, seed, scale) : beastMotor(rig, inst, set, seed) : rig.spec.plan?.k === 'crawler' ? crawlerMotor(rig, inst, set, seed) : motorMore(rig, inst, set, seed) ?? bipedMotor(rig, inst, set, seed);
  const { gait } = motor, sec = newSecondary(rig, seed);
  const secIn: SecondaryInput = { dt: 0, fwd: 0, side: 0, vy: 0, yaw: 0, dead: 0, cast: 0, used: null };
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
  let castClip: Clip | null = null, castSchool: School | null = null, castKind = '', castP = 0, castAge = 0, lastCastKind = '', sinceCast = 9, lastCastP = 0;
  let load = 0, loadOn = false, low = 0, lowOn = false, ridePose: Pose | null = null, rideOn: RideMotion | null = null;
  // Everybody starts at a different point, or a whole square would scratch its head at once.
  let fidget: Clip | null = null, fidgetT = 0, fidgetIn = (set.fidgets?.every ?? 0) * (0.2 + ((seed * 7) % 13) / 13), fidgetNo = seed % 5;
  // Two of a pack do not chew in step.
  let blows = 0, pastime: Clip | null = null, doing: Doing | null = null, pastT = ((seed * 11) % 17) / 17, pastW = 0;
  let ready = 0, readyTarget = 0, air = 0, stunW = 0, stunOn = false;
  let flinchT = 9, flinchSide = 1, flinchBack = 1, flinchAmp = 1;
  let landV = 0, landX = 0, wasGrounded = true, lastVy = 0;
  const swimmer = rig.spec.plan ? null : createSwimmer(rig.spec, seed % 7), grips = [rig.index.gripR, rig.index.gripL] as const;
  let shown = 0;
  let deadOn = false, deadT = 0, castLevel = 0, deadLevel = 0;

  const clipFor = (a: CharacterAction, school: School | null = null): Clip | null => {
    const list = (school && set.clips[`${a}:${school}`]) ?? set.clips[a] ?? set.clips.attack;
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
      const c = clipFor(a, raised ? castSchool : null);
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
    get blows() { return blows; },
    get footfalls() { return set.gait.hover ? 0 : gait.steps; },
    get strokes() { return swimmer?.strokes ?? 0; },
    play(a, ms) {
      if (deadOn) return;
      if (a === 'hit') { flinchT = 0; flinchSide = -flinchSide; flinchBack = 1; flinchAmp = ms ? Math.min(1.4, ms / 220) : 1; return; }
      if (a === 'attack2') { counter.attack = 1; a = 'attack'; }
      if (a === 'jump' && !set.clips.jump) { landV += 1.6; return; }
      const follows = sinceCast < 0.2 && lastCastP > 0.85 && (lastCastKind === a || (lastCastKind === 'channel' && (a === 'throw' || a === 'shoot')));
      const c = clipFor(a, follows ? castSchool : null);
      if (!c) return;
      action = c;
      contactIn = -1;
      actionDur = Math.max(0.16, (ms ?? c.dur) / 1000);
      // Coming out of a finished wind-up the weapon is already up: go straight to the drop.
      actionT = follows ? Math.max(0, c.entry) : 0;
      transition(follows ? 0.05 : 0.065);
    },
    cast(kind, progress, school) {
      if (kind === null) {
        if (!castClip) return;
        lastCastKind = castKind; lastCastP = castP; sinceCast = 0;
        castClip = null;
        transition(0.13);
        // A finished cast always reads as released, even if nobody asks for an action.
        if (castP > 0.95 && !action && !deadOn && !workClip(rig.spec, castKind)) {
          const rel = (castSchool && set.clips[`${castKind as CharacterAction}:${castSchool}`]) ?? set.clips[castKind as CharacterAction] ?? set.clips.throw;
          if (rel?.length) { action = rel[0]!; actionDur = action.dur / 1000; actionT = Math.max(0, action.entry); }
        }
        return;
      }
      castP = clamp01(progress);
      if (castClip && castKind === kind) return;
      castKind = kind; castAge = 0; castSchool = school ?? null;
      castClip = workClip(rig.spec, kind) ?? (school && set.casts[`${kind}:${school}`]) ?? set.casts[kind] ?? set.casts.channel ?? null;
      action = null;
      transition(0.12);
    },
    combat(on) { readyTarget = on ? 1 : 0; },
    stun(on) { if (on !== stunOn) { stunOn = on; if (on) { action = null; transition(0.1); } } },
    burden(on) { loadOn = on; },
    low(on) { lowOn = on; gait.step = on ? LOW_STEP : 1; },
    busy(next) {
      if (next === doing) return;
      // Out of the ground takes longer than up from the fire.
      const from = doing;
      doing = next; pastime = next ? pastimeClips(rig.spec)[next] ?? null : null;
      if (pastime) { fidget = null; if (next === 'howl') pastT = 0; }
      transition(from === 'buried' ? 1.15 : 0.5);
    },
    hurry(on) { gait.step = on ? 0.7 : 1; },
    ride(pose, m) { if ((pose === null) !== (ridePose === null)) transition(0.25); ridePose = pose; rideOn = pose ? m ?? null : null; },
    get flight() { return 'flight' in motor ? (motor as unknown as { flight: RideMotion }).flight : null; },
    restyle(next, used) {
      secIn.used = used;
      if (next === current) return;
      current = next;
      set.fidgets = undefined; set.beast = undefined; set.saddle = undefined; set.stowed = undefined;
      Object.assign(set, next);
      fidget = null;
      if (castClip) castClip = workClip(rig.spec, castKind) ?? (castSchool && set.casts[`${castKind}:${castSchool}`]) ?? set.casts[castKind] ?? set.casts.channel ?? null;
      transition(0.22);
    },
    dead(on, instant) {
      if (on === deadOn && !instant) return;
      deadOn = on;
      deadT = instant && on ? 60 : 0;
      action = null; castClip = null; fidget = null;
      if (instant) { fresh = true; blendT = 1; } else transition(on ? 0.1 : 0.25);
    },
    update(dt, m) {
      time += dt; sinceCast += dt;
      const speed = m.speed / scale;
      ready += (readyTarget - ready) * (1 - Math.exp(-dt * 9));

      // Landing squash: a spring kicked by fall speed.
      if (ridePose) wasGrounded = m.grounded;
      if (m.grounded && !wasGrounded) { landV -= Math.min(3.2, 0.9 + Math.abs(lastVy) * 0.26) * (0.4 + 0.6 * set.flinch); transition(0.07); }
      if (!m.grounded && wasGrounded) { landV += 1.5; transition(0.07); }
      wasGrounded = m.grounded; lastVy = m.vy;
      const h = Math.min(dt, 0.05);
      landV += (-landX * 340 - landV * 19) * h; landX += landV * h;

      // 1. Base stance.
      const r = smooth(ready);
      if (ridePose && !deadOn) pose.set(set.saddle ?? ridePose); else for (let i = 0; i < pose.length; i++) pose[i] = set.relax[i]! + (set.ready[i]! - set.relax[i]!) * r;

      if (deadOn) {
        deadT += dt;
        const t = clamp01((deadT * 1000) / set.death.dur);
        applyClip(set.death, t, 1, 1, pose);
        motor.lie?.(pose, dt);
        deadLevel = smooth(t * 1.4);
        castLevel = Math.max(0, castLevel - dt * 8);
      } else {
        deadLevel = 0;
        motor.breathe(pose, time, r);
        if (rideOn) sitting(pose, rideOn, time);
        if (pastime) {
          const was = pastT, now = pastT + (dt * 1000) / pastime.dur;
          for (const b of (doing && BEATS[doing]) || NO_BEATS) if ((was < b && now >= b) || now >= 1 + b) blows++;
          pastT = now % 1; pastW = (1 - r) * (1 - gait.w);
          if (pastW > 0.01) applyClip(pastime, pastT, pastW, 1, pose);
        } else if (set.fidgets && !ridePose) {
          const calm = r < 0.05 && gait.w < 0.05 && !action && !castClip && !stunOn && !loadOn && !lowOn;
          if (fidget) {
            fidgetT += (dt * 1000) / fidget.dur;
            if (fidgetT >= 1) { fidget = null; fidgetIn = set.fidgets.every * (0.6 + ((fidgetNo * 37) % 9) / 10); }
            else if (calm) applyClip(fidget, fidgetT, clipWeight(fidget, fidgetT) * smooth(fidgetT * (fidget.dur / 220)), 1, pose);
            else { fidget = null; fidgetIn = set.fidgets.every; transition(0.12); }
          } else if (calm && (fidgetIn -= dt) <= 0) { fidget = set.fidgets.clips[fidgetNo++ % set.fidgets.clips.length]!; fidgetT = 0; }
        }

        // 2. Legs and torso follow the ground.
        const afloat = swimmer !== null && !ridePose && ((m.swim ?? 0) > 0 || swimmer.w > 0);
        if (afloat && m.swim) gait.w = 0; else if (!ridePose) motor.walk(pose, dt, speed, m); else gait.w = 0;
        if (afloat) swimmer.apply(pose, dt, m, scale, r > 0.3 || action !== null || castClip !== null || stunOn, time);

        load += ((loadOn ? 1 : 0) - load) * (1 - Math.exp(-dt * 7));
        if (load > 0.01) {
          const heave = Math.sin(time * 3.1) * 0.02 * (1 - gait.w);
          pose[CH.spRx] = pose[CH.spRx]! + (0.2 + heave) * load; pose[CH.chRx] = pose[CH.chRx]! + 0.1 * load; pose[CH.hdRx] = pose[CH.hdRx]! - 0.24 * load;
          pose[CH.hipY] = pose[CH.hipY]! - 0.045 * load; pose[CH.hipZ] = pose[CH.hipZ]! + 0.05 * load;
        }

        low += ((lowOn && !afloat && !ridePose ? 1 : 0) - low) * (1 - Math.exp(-dt * 12));
        if (low > 0.01) {
          const leg = rig.spec.thigh + rig.spec.shin; pose[CH.hipY] = pose[CH.hipY]! - leg * LOW_LEG * low; pose[CH.hipZ] = pose[CH.hipZ]! - leg * 0.08 * low;
          pose[CH.hipRx] = pose[CH.hipRx]! + 0.18 * low; pose[CH.spRx] = pose[CH.spRx]! + 0.34 * low; pose[CH.chRx] = pose[CH.chRx]! + 0.2 * low; pose[CH.hdRx] = pose[CH.hdRx]! - 0.56 * low;
        }

        // 3. Air.
        air += ((m.grounded || ridePose ? 0 : 1) - air) * (1 - Math.exp(-dt * 20));
        if (air > 0.01) motor.air(pose, air, clamp01(0.5 + m.vy * 0.09));

        // 4. Cast pose, driven by progress so it always finishes on time.
        const lower = ridePose ? 0 : (1 - gait.w * 0.92) * (1 - 0.8 * (swimmer?.w ?? 0));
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
          motor.flinch(pose, e, flinchBack, flinchSide);
        }

        // 7. Stun.
        stunW += ((stunOn ? 1 : 0) - stunW) * (1 - Math.exp(-dt * 12));
        if (stunW > 0.01) motor.stun(pose, stunW, time);

        motor.spring(pose, landX);
      }

      if (blendPending) { poseDelta(last, pose, offset); blendT = 0; blendPending = false; }
      if (blendT < 1) {
        blendT = Math.min(1, blendT + dt / blendDur);
        const k = (1 - blendT) * (1 - blendT);
        for (let i = 0; i < pose.length; i++) pose[i] = pose[i]! + offset[i]! * k;
      }
      last.set(pose);
      fresh = false;

      motor.solve(pose);
      const away = swimmer !== null && !deadOn && !ridePose ? swimmer.stowed * swimmer.w : 0;
      if (away > 0.002 || shown > 0) { shown = away > 0.002 ? away : 0; stow(inst, grips[0], B.padR, set.stowed?.R, shown); stow(inst, grips[1], B.padL, set.stowed?.L, shown); }
      secIn.dt = dt; secIn.fwd = ridePose ? Math.min(7, speed * 0.6) : speed * Math.cos(m.moveAngle) * (m.grounded ? gait.w : 1); secIn.side = speed * Math.sin(m.moveAngle) * gait.w;
      secIn.vy = m.vy; secIn.yaw = m.yaw; secIn.dead = deadLevel; secIn.cast = castLevel; secIn.seated = ridePose !== null; secIn.lying = swimmer?.lying ?? 0;
      updateSecondary(rig, inst, sec, pose, secIn);
    },
  };
}
