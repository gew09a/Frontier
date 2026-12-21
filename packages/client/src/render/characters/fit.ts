import { CH, FIRST_ABSOLUTE, type Channel, type PoseSpec } from './channels.ts';
import type { Key } from './clip.ts';
import type { RigSpec } from './rig.ts';

/**
 * Clips are authored on the reference body (shoulders 0.26 above the chest pivot, arms 0.57 long,
 * legs 0.70). A Fit re-targets hand grips and body offsets so one clip library serves every rig.
 */
export interface Fit { arm: number; leg: number; dy: number; sx: number }

export function fitFor(s: RigSpec): Fit {
  const arm = (s.upperArm + s.foreArm) / 0.57;
  return { arm, leg: (s.thigh + s.shin) / 0.7, dy: s.shoulderY - s.chestY - 0.26 * arm, sx: s.shoulderX - 0.33 * arm };
}

const LEG = new Set<Channel>(['rootX', 'rootY', 'rootZ', 'hipX', 'hipY', 'hipZ', 'fRx', 'fRy', 'fRz', 'fLx', 'fLy', 'fLz']);

export function fitPose<T extends PoseSpec>(f: Fit, p: T): T {
  const out: Record<string, unknown> = { ...p };
  for (const k in p) {
    const c = k as Channel, v = p[c];
    if (typeof v !== 'number' || !(k in CH)) continue;
    if (LEG.has(c)) out[k] = v * f.leg;
    else if (CH[c] >= FIRST_ABSOLUTE) {
      // Keep each hand on its own side of wider shoulders; hands near the centre line stay centred.
      if (c === 'rx' || c === 'lx') out[k] = v * f.arm + Math.sign(v) * f.sx * Math.min(1, Math.abs(v) / 0.33);
      else if (c === 'ry' || c === 'ly') out[k] = v * f.arm + f.dy;
      else if (c === 'rz' || c === 'lz' || c === 'twoAt') out[k] = v * f.arm;
    }
  }
  return out as T;
}
export const fitKeys = (f: Fit, keys: readonly Key[]): Key[] => keys.map((k) => fitPose(f, k));
