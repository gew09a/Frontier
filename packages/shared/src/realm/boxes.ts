import { hypot } from '../town/shape.ts';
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
  const dx = b.x - a.x, dz = b.z - a.z, far = hypot(a.hx, a.hz) + hypot(b.hx, b.hz) + gap;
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
  return hypot(Math.max(0, Math.abs(dx * c - dz * s) - b.hx), Math.max(0, Math.abs(dx * s + dz * c) - b.hz));
}
/** A point given in the box's own terms: `right` of its middle, `before` its middle. */
export const beside = (b: Box, right: number, before: number): Spot => ({ x: b.x + Math.cos(b.yaw) * right + Math.sin(b.yaw) * before, z: b.z - Math.sin(b.yaw) * right + Math.cos(b.yaw) * before });

/** Out of whatever stands there, by the shortest way, with room for somebody of radius `r`; the same spot if nothing does. By the footprint, so it also holds for a house one can walk into. */
export function outOf(list: readonly { kind: StructureKind; x: number; z: number; yaw: number; s: number }[], at: Spot, r: number): Spot {
  let { x, z } = at;
  // Out of one thing may be into the next.
  for (let round = 0; round < 4; round++) {
    let hit = false;
    for (const o of list) {
      const f = FOOTPRINTS[o.kind];
      if (f.k !== 'box' && f.k !== 'circle') continue;
      const dx = x - o.x, dz = z - o.z;
      if (f.k === 'circle') { const d = hypot(dx, dz), want = f.r * o.s + r; if (d < want) { const k = d < 0.05 ? 0 : want / d; x = o.x + (k ? dx * k : want); z = o.z + (k ? dz * k : 0); hit = true; } continue; }
      const c = Math.cos(o.yaw), n = Math.sin(o.yaw), right = dx * c - dz * n, before = dx * n + dz * c, hx = f.hx * o.s + r, hz = f.hz + r;
      if (Math.abs(right) >= hx || Math.abs(before) >= hz) continue;
      const side = hx - Math.abs(right) < hz - Math.abs(before), a = side ? (right < 0 ? -hx : hx) : right, b = side ? before : before < 0 ? -hz : hz;
      x = o.x + a * c + b * n; z = o.z - a * n + b * c; hit = true;
    }
    if (!hit) break;
  }
  return { x, z };
}
