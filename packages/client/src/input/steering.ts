/**
 * Pure steering maths. Convention shared with the simulation: yaw 0 looks along +z and grows
 * toward +x, so forward = [sin, cos] and, seen from behind, right = [-cos, sin].
 */
export interface Vec2 { x: number; z: number }

export const angleDelta = (from: number, to: number): number => Math.atan2(Math.sin(to - from), Math.cos(to - from));

/** Camera-relative axes to a world direction of length 0..1. Diagonals are not faster. */
export function moveDirection(forward: number, right: number, cameraYaw: number, out: Vec2): Vec2 {
  const s = Math.sin(cameraYaw), c = Math.cos(cameraYaw);
  const x = s * forward - c * right;
  const z = c * forward + s * right;
  const m = Math.hypot(x, z);
  const k = m > 1 ? 1 / m : 1;
  out.x = m < 1e-6 ? 0 : x * k;
  out.z = m < 1e-6 ? 0 : z * k;
  return out;
}

export function turnToward(current: number, wanted: number, maxStep: number): number {
  const d = angleDelta(current, wanted);
  return Math.abs(d) <= maxStep ? wanted : current + Math.sign(d) * maxStep;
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
