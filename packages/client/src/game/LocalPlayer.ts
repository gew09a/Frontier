import { mayGo } from './nearLand.ts';
import { DIVING, FLYING, GO_UNDER, INPUT_DT, type MoveMode } from '@frontier/shared';
import type { EventBus } from '../contracts.ts';
import type { Input } from '../input/Input.ts';
import { climbAngle, createCourse, desiredFacing, moveDirection, turnToward, type FacingInput, type Vec2 } from '../input/steering.ts';
import type { PredictedPose, Prediction } from '../net/Prediction.ts';
import type { GameState } from './State.ts';

/** Longest stretch simulated in one frame. Longer stalls are dropped: the server would not pay for them either. */
const MAX_STEPS = 15;
/** Nothing but a jump makes one this much faster upwards from one command to the next, m/s. */
const KICK = 3;
const TURN_RATE = 14;
/** Acting on something snaps the body round: half a turn in a tenth of a second. */
const ACT_TURN_RATE = 30;
/** Under mouselook the body has to keep up with the hand. */
const LOOK_TURN_RATE = 32;
/** After an instant attack the character keeps facing its victim this long, even on the run. */
const ENGAGE_MS = 420;
/** Near enough to begin; from here on he slows down; and whoever is held up by something begins where he is. */
const THERE_M = 0.13, SHORT_M = 0.45, STEP_MS = 750;

export interface LocalPlayer {
  /** Movement keys held, airborne or dashing. Interrupts casting. */
  readonly moving: boolean;
  /** Simulated ms since the first command of the current movement; 0 = standing still. */
  readonly movingFor: number;
  /** Heading the server believes in. */
  readonly facing: number;
  /** Heading that is drawn; chases `facing`. */
  readonly visualYaw: number;
  readonly pose: PredictedPose;
  /** On foot, swimming, diving or flying. */
  readonly mode: MoveMode;
  jump(): void;
  /** Turn to a target because we are attacking it. `holdMs` 0 = until release(). */
  engage(targetId: number, nowMs: number, holdMs?: number): void;
  release(nowMs: number): void;
  /** Go to that place, a step or two off, and then do it. Any key of one's own ends it, and it is not done. */
  stepTo(x: number, z: number, nowMs: number, then: () => void): void;
  /**
   * Simulate the next command now instead of at its due time (the clock is debited, so nobody
   * gains speed). Used when an ability depends on the heading: the server judges it by the yaw
   * of the last command, so that command must already carry the new one.
   */
  stepNow(nowMs: number): void;
  /** Run the fixed steps that are due and update the drawn pose. */
  update(dt: number, nowMs: number): void;
  /** Test hook: world-space direction that replaces the keyboard. */
  setOverride(x: number, z: number, up?: number, fast?: boolean): void;
  place(yaw: number): void;
  /**
   * Carry on after a pause without walking through the time that was lost. The next update runs a
   * single command and sends it at once: the server only banks movement time for players it is
   * hearing from, and would drop a burst that arrives out of silence.
   */
  resume(): void;
  /** Stand still on the spot: the link is down and nothing we do counts. */
  halt(): void;
}

export interface LocalPlayerDeps {
  prediction: Prediction;
  input: Pick<Input, 'forward' | 'right' | 'turn' | 'mouselook' | 'freeLook' | 'consumeTaps'> & Partial<Pick<Input, 'rise' | 'fast'>>;
  /** Read, and swung back behind the character after looking around. */
  camera: { yaw: number; readonly pitch?: number };
  state: GameState;
  bus: EventBus;
  /** Put unsent commands on the wire. */
  flush(): void;
}

export function createLocalPlayer(d: LocalPlayerDeps): LocalPlayer {
  const { prediction, input, camera, state, bus } = d;
  const pose: PredictedPose = { x: 0, y: 0, z: 0, vx: 0, vy: 0, vz: 0, speed: 0, grounded: true, sheet: 0 };
  const dir: Vec2 = { x: 0, z: 0 };
  const course = createCourse(camera);
  const facingIn: FacingInput = {
    current: 0, cameraYaw: 0, mouselook: false, moveX: 0, moveZ: 0, targetYaw: null, engaged: false, inCombat: false, dashing: false,
  };
  let override: (Vec2 & { up: number; fast: boolean }) | null = null;
  /** In the air and under water: how much of the wish goes up. In the air: whether to hurry. */
  let up = 0, fast = false;
  let acc = 0;
  let facing = 0;
  let visualYaw = 0;
  /** Space was pressed: goes out with the next command. How long it holds, both sides know (shared/movement.ts). */
  let pressed = false;
  let engagedId = -1;
  let engagedUntil = 0;
  let lastX = 0, lastZ = 0;
  let resuming = false;
  /** The step or two to where the hands are needed. */
  let going: { x: number; z: number; until: number; then: () => void } | null = null;
  /** First command of the current stretch of movement, or -1. */
  let movingSeq = -1;

  const yawTo = (id: number): number | null => {
    const e = id === state.selfId ? undefined : state.entities.get(id);
    if (!e) return null;
    const dx = e.x - pose.x, dz = e.z - pose.z;
    return dx * dx + dz * dz < 0.09 ? null : Math.atan2(dx, dz);
  };

  const readInput = () => {
    const alive = state.me !== null && state.me.state !== 'dead';
    up = 0; fast = false;
    // Whoever looks over somebody's shoulder walks nowhere meanwhile.
    if (!alive || state.desk?.self.watching) { dir.x = dir.z = 0; return; }
    if (override) { dir.x = override.x; dir.z = override.z; up = override.up; fast = override.fast; return; }
    const { flying, diving, swimming } = prediction;
    if (!flying && !diving && !swimming) {
      moveDirection(input.forward, input.right, course.yaw, dir);
      if (!going) return;
      if (dir.x !== 0 || dir.z !== 0 || pressed) { going = null; return; }
      const dx = going.x - prediction.state.x, dz = going.z - prediction.state.z, d = Math.hypot(dx, dz);
      // The last step is as short as it has to be.
      if (d > THERE_M) { const k = Math.min(1, d / SHORT_M) / d; dir.x = dx * k; dir.z = dz * k; }
      return;
    }
    // Forward is where the camera looks, up and down included. On the surface only a look well down counts, or the key for it: a glance at the water drowns nobody.
    const climb = climbAngle(camera.pitch ?? 0), level = input.forward * Math.cos(climb);
    if (swimming && input.forward * Math.sin(climb) + (input.rise ?? 0) > -GO_UNDER) { moveDirection(input.forward, input.right, course.yaw, dir); return; }
    moveDirection(level, input.right, course.yaw, dir);
    up = Math.max(-1, Math.min(1, input.forward * Math.sin(climb) + (input.rise ?? 0)));
    fast = flying && (input.fast ?? false);
    const m = Math.hypot(dir.x, up, dir.z);
    if (m > 1) { dir.x /= m; dir.z /= m; up /= m; }
  };

  const steer = (nowMs: number) => {
    const me = state.me;
    if (!me || me.state === 'dead') return;
    const engaged = engagedId >= 0 && nowMs < engagedUntil;
    const target = state.target;
    facingIn.current = facing;
    facingIn.cameraYaw = camera.yaw;
    facingIn.mouselook = input.mouselook && !override;
    facingIn.moveX = dir.x; facingIn.moveZ = dir.z;
    facingIn.engaged = engaged;
    facingIn.targetYaw = engaged ? yawTo(engagedId) : target && target.hostile && target.state !== 'dead' ? yawTo(target.id) : null;
    facingIn.inCombat = me.state === 'combat' || (state.self?.combat ?? false);
    facingIn.dashing = prediction.dashing;
    facing = desiredFacing(facingIn);
  };

  const step = () => {
    const s = prediction.state;
    const grounded = s.grounded, fall = s.vy, flying = s.mode === FLYING;
    const jump = pressed && !flying && s.mode !== DIVING;
    pressed = false;
    if (!mayGo(s.x, s.z, dir.x, dir.z)) dir.x = dir.z = 0;
    prediction.step(dir.x, dir.z, facing, jump, up, fast);
    const moves = dir.x !== 0 || dir.z !== 0 || up !== 0 || !s.grounded || prediction.dashing;
    if (!moves) movingSeq = -1; else if (movingSeq < 0) movingSeq = prediction.seq;
    if (!flying && s.vy > KICK && s.vy > fall + KICK) bus.emit({ e: 'local:jump' });
    else if (!grounded && s.grounded) bus.emit({ e: 'local:land', speed: Math.abs(fall) });
  };

  return {
    get moving() { return dir.x !== 0 || dir.z !== 0 || (up !== 0 && prediction.diving) || !prediction.state.grounded || prediction.dashing; },
    get movingFor() { return movingSeq < 0 ? 0 : (prediction.seq - movingSeq + 1) * INPUT_DT * 1000; },
    get facing() { return facing; },
    get visualYaw() { return visualYaw; },
    pose,
    get mode() { return prediction.state.mode; },
    jump() { pressed = true; },
    engage(id, nowMs, holdMs = ENGAGE_MS) {
      engagedId = id;
      engagedUntil = holdMs === 0 ? Infinity : nowMs + holdMs;
    },
    stepTo(x, z, nowMs, then) { if (prediction.flying || prediction.diving || prediction.swimming) { then(); return; } going = { x, z, until: nowMs + STEP_MS, then }; },
    release(nowMs) { if (engagedUntil === Infinity) engagedUntil = nowMs; },
    stepNow(nowMs) {
      if (acc <= -INPUT_DT * 0.5) return;
      readInput();
      steer(nowMs);
      step();
      acc -= INPUT_DT;
    },
    update(dt, nowMs) {
      const resumed = resuming;
      resuming = false;
      if (resumed) { acc = 0; dt = INPUT_DT; }
      acc += dt;
      let steps = Math.max(0, Math.floor(acc / INPUT_DT));
      acc -= steps * INPUT_DT;
      if (steps > MAX_STEPS) steps = MAX_STEPS;
      course.update(dt, input.mouselook || input.turn !== 0 ? 'steer' : input.freeLook ? 'look' : null, input.forward !== 0 || input.right !== 0);
      readInput();
      steer(nowMs);
      const turned = dir.x !== lastX || dir.z !== lastZ;
      for (let i = 0; i < steps; i++) step();
      if (steps > 0) {
        input.consumeTaps();
        // Two commands per message, except when intent changes: that should reach the server first.
        if (prediction.unsent >= 2 || turned || resumed) d.flush();
        lastX = dir.x; lastZ = dir.z;
      }
      if (going && steps > 0 && ((dir.x === 0 && dir.z === 0) || nowMs > going.until)) { const { then } = going; going = null; dir.x = dir.z = 0; then(); }
      prediction.sample(acc / INPUT_DT, dt, pose);
      visualYaw = turnToward(visualYaw, facing, (facingIn.mouselook ? LOOK_TURN_RATE : facingIn.engaged ? ACT_TURN_RATE : TURN_RATE) * dt);
    },
    setOverride(x, z, rise = 0, hurry = false) {
      const m = Math.hypot(x, z, rise), k = 1 / Math.max(1, m);
      override = m < 1e-6 ? null : { x: x * k, z: z * k, up: rise * k, fast: hurry };
    },
    resume() { resuming = true; },
    halt() {
      pose.speed = pose.vx = pose.vy = pose.vz = 0;
      dir.x = dir.z = 0;
    },
    place(yaw) {
      facing = visualYaw = yaw;
      course.reset();
      acc = 0;
      resuming = true;
      pressed = false;
      engagedId = -1; engagedUntil = 0; going = null;
      prediction.sample(1, 0, pose);
    },
  };
}
