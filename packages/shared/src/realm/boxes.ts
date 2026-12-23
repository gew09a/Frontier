import { FOOTPRINTS, type StructureKind } from '../frontier/layout.ts';
import type { Spot } from './ground.ts';

/** Houses as turned boxes, streets as strings of points: all that laying out a place has to know about either. */
export interface Box extends Spot { hx: number; hz: number; yaw: number }
export interface Street { points: Spot[]; half: number; /** Laid out here, not by the land. */ own?: boolean; /** Ends inside the wall. */ inner?: boolean }

export const sizeOf = (kind: StructureKind, s = 1): { hx: number; hz: number } => {
  const f = FOOTPRINTS[kind];
  if (f.k === 'none') return kind === 'field' ? { hx: 5.5 * s, hz: 4.5 * s } : kind === 'dock' ? { hx: 1.4, hz: 5 } : { hx: 0.8, hz: 0.8 };
  return f.k === 'circle' ? { hx: f.r * s, hz: f.r * s } : { hx: f.hx * s, hz: f.hz };
};

/** Do two turned boxes come closer than `gap`? Separating axes, the way it has always been done. */
export function touch(a: Box, b: Box, gap: number): boolean {
  const dx = b.x - a.x, dz = b.z - a.z, far = Math.hypot(a.hx, a.hz) + Math.hypot(b.hx, b.hz) + gap;
  if (dx * dx + dz * dz > far * far) return false;
  for (const [p, q] of [[a, b], [b, a]] as const) {
    const c = Math.cos(p.yaw), s = Math.sin(p.yaw), t = q.yaw - p.yaw, ct = Math.abs(Math.cos(t)), st = Math.abs(Math.sin(t));
    if (Math.abs(dx * c - dz * s) > p.hx + q.hx * ct + q.hz * st + gap || Math.abs(dx * s + dz * c) > p.hz + q.hx * st + q.hz * ct + gap) return false;
  }
  return true;
}
/** Metres from a point to a box, 0 inside. */
export function beyondBox(b: Box, x: number, z: number): number {
  const c = Math.cos(b.yaw), s = Math.sin(b.yaw), dx = x - b.x, dz = z - b.z;
  return Math.hypot(Math.max(0, Math.abs(dx * c - dz * s) - b.hx), Math.max(0, Math.abs(dx * s + dz * c) - b.hz));
}
/** A point given in the box's own terms: `right` of its middle, `before` its middle. */
export const beside = (b: Box, right: number, before: number): Spot => ({ x: b.x + Math.cos(b.yaw) * right + Math.sin(b.yaw) * before, z: b.z - Math.sin(b.yaw) * right + Math.cos(b.yaw) * before });
