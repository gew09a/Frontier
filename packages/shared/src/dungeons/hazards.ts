import type { HazardDef, HazardRun } from './types.ts';

/** Where a moving hazard is at a given time, and whom it touches. The server judges by it, the client draws by it. */
export interface HazardPath { x: number; z: number; yaw: number; x2: number; z2: number; yaw2: number; start: number; end: number }
export interface HazardPose { x: number; z: number; yaw: number; /** Rings: how wide it has grown. */ r: number }

const TAU = Math.PI * 2;

export function pathOf(run: HazardRun, marks: Readonly<Record<string, { x: number; z: number; yaw?: number }>>): Pick<HazardPath, 'x' | 'z' | 'yaw' | 'x2' | 'z2' | 'yaw2'> {
  const a = marks[run.at]!, b = run.to ? marks[run.to]! : a, yaw = run.to ? Math.atan2(b.x - a.x, b.z - a.z) : a.yaw ?? 0;
  return { x: a.x, z: a.z, yaw, x2: b.x, z2: b.z, yaw2: yaw + (run.turns ?? 0) * TAU };
}

/** Before `start` it waits where it begins. */
export function hazardPose(def: HazardDef, p: HazardPath, at: number, out: HazardPose): HazardPose {
  const t = Math.max(0, Math.min(1, (at - p.start) / (p.end - p.start)));
  out.x = p.x + (p.x2 - p.x) * t;
  out.z = p.z + (p.z2 - p.z) * t;
  out.yaw = p.yaw + (p.yaw2 - p.yaw) * t;
  out.r = def.shape.k === 'ring' ? def.shape.from + (def.shape.to - def.shape.from) * t : 0;
  return out;
}

/** `slack`: how much of a body may be in it. Close calls go to the player. */
export function hazardTouches(def: HazardDef, at: HazardPose, x: number, z: number, slack = 0.12): boolean {
  const dx = x - at.x, dz = z - at.z, { shape } = def;
  switch (shape.k) {
    case 'outside': return Math.hypot(dx, dz) > shape.r + 0.1 + slack;
    case 'disc': return Math.hypot(dx, dz) < shape.r + 0.45 - slack * 2;
    case 'ring': return Math.abs(Math.hypot(dx, dz) - at.r) < shape.thick / 2 + 0.2 - slack;
    case 'bar': { const s = Math.sin(at.yaw), c = Math.cos(at.yaw); return Math.abs(dx * s + dz * c) < shape.d / 2 + 0.2 - slack && Math.abs(dx * c - dz * s) < shape.w / 2 - slack; }
    case 'arm': { const s = Math.sin(at.yaw), c = Math.cos(at.yaw), along = dx * s + dz * c; return along > 0 && along < shape.len && Math.abs(dx * c - dz * s) < shape.thick / 2 + 0.2 - slack; }
  }
}

/** A trap's clock: quiet, threatening or going off, and how far into that it is (0..1). `since`: ms since the copy was made. */
export function trapPhase(t: { everyMs: number; warnMs: number; onMs: number; offsetMs: number }, since: number): { on: boolean; warn: boolean; k: number } {
  const at = (((since - t.offsetMs) % t.everyMs) + t.everyMs) % t.everyMs, quiet = t.everyMs - t.warnMs - t.onMs;
  if (at < quiet) return { on: false, warn: false, k: at / quiet };
  if (at < quiet + t.warnMs) return { on: false, warn: true, k: (at - quiet) / t.warnMs };
  return { on: true, warn: false, k: (at - quiet - t.warnMs) / t.onMs };
}
