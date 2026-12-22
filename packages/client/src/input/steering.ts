/**
 * Pure steering maths. Convention shared with the simulation: yaw 0 looks along +z and grows
 * toward +x, so forward = [sin, cos] and, seen from behind, right = [-cos, sin].
 */
export interface Vec2 { x: number; z: number }

export const angleDelta = (from: number, to: number): number => Math.atan2(Math.sin(to - from), Math.cos(to - from));

/** Axes relative to a course (see createCourse) to a world direction of length 0..1. Diagonals are not faster. */
export function moveDirection(forward: number, right: number, course: number, out: Vec2): Vec2 {
  const s = Math.sin(course), c = Math.cos(course);
  const x = s * forward - c * right;
  const z = c * forward + s * right;
  const m = Math.hypot(x, z);
  const k = m > 1 ? 1 / m : 1;
  out.x = m < 1e-6 ? 0 : x * k;
  out.z = m < 1e-6 ? 0 : z * k;
  return out;
}

/** How steeply the camera looks down when nobody means anything by it: then one flies level. */
const LEVEL_PITCH = 0.34, LEVEL_SLACK = 0.09;
/** Which way is forward in the air: radians up (or down) for a camera at this pitch. It goes where one looks. */
export function climbAngle(pitch: number): number {
  const p = LEVEL_PITCH - pitch, past = Math.max(0, Math.abs(p) - LEVEL_SLACK);
  return Math.sign(p) * Math.min(1.4, past * 1.25);
}

export function turnToward(current: number, wanted: number, maxStep: number): number {
  const d = angleDelta(current, wanted);
  return Math.abs(d) <= maxStep ? wanted : current + Math.sign(d) * maxStep;
}

/** Half-life of the way back behind the character, and the fastest it goes (rad/s). */
const SWING_S = 0.14, SWING_MAX = 7;

/**
 * Which way "forward" is. Normally where the camera looks. Looking around with the left button moves
 * only the camera: the course stays, so whoever is running runs on. Once the button is up again and
 * the character moves, the camera swings back behind it. The right button, or turning with the keys,
 * takes the course to where the camera looks, at once.
 */
export interface Course {
  readonly yaw: number;
  /** `hand`: what the mouse is doing with the camera at the moment. Once per frame, before anybody asks for the direction. */
  update(dt: number, hand: 'look' | 'steer' | null, moving: boolean): void;
  reset(): void;
}
export function createCourse(camera: { yaw: number }): Course {
  let yaw = camera.yaw, apart = false;
  return {
    get yaw() { return yaw; },
    update(dt, hand, moving) {
      if (hand === 'steer') apart = false; else if (hand === 'look') apart = true;
      if (apart && hand === null && moving) {
        const d = angleDelta(camera.yaw, yaw), step = Math.min(Math.abs(d) * (1 - 0.5 ** (dt / SWING_S)), SWING_MAX * dt);
        if (Math.abs(d) < 0.004) { camera.yaw += d; apart = false; } else camera.yaw += Math.sign(d) * step;
      }
      if (!apart) yaw = camera.yaw;
    },
    reset() { yaw = camera.yaw; apart = false; },
  };
}

export interface FacingInput {
  current: number;
  cameraYaw: number;
  mouselook: boolean;
  moveX: number; moveZ: number;
  /** Direction to the target, or null without one. */
  targetYaw: number | null;
  /** Casting at it, or just fired at it. */
  engaged: boolean;
  inCombat: boolean;
  dashing: boolean;
}

/** Which way the character should face. This is the yaw the server gets; the visual turn chases it. */
export function desiredFacing(f: FacingInput): number {
  // A leap keeps its heading: turning in mid-air would look like the dash changed direction.
  if (f.dashing) return f.current;
  if (f.mouselook) return f.cameraYaw;
  if (f.engaged && f.targetYaw !== null) return f.targetYaw;
  if (f.moveX !== 0 || f.moveZ !== 0) return Math.atan2(f.moveX, f.moveZ);
  if (f.inCombat && f.targetYaw !== null) return f.targetYaw;
  return f.current;
}
