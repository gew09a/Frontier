import { cos, sin } from '../exact.ts';
import { FOOTPRINTS, type Structure } from '../frontier/layout.ts';
import type { Room } from '../vale/rooms.ts';

/** Where one asks how high the street is before a door: at the sill, and a pace and two further out; and in between, for the floor. One place for it, because the bake asks there too (`HubPlan.sills`). */
const OUT = [0.2, 0.7, 1.2, 0.6] as const;
export type Sill = readonly [number, number, number, number];
export function sillSpots(s: Structure, room: Room): { x: number; z: number }[] {
  const f = FOOTPRINTS[s.kind], hz = f.k === 'box' ? f.hz : 3, c = cos(s.yaw), n = sin(s.yaw), u = room.door[0] * s.s;
  return OUT.map((q) => { const v = hz + q; return { x: s.x + u * c + v * n, z: s.z - u * n + v * c }; });
}
/** Does somebody who stands there stand on the steps of this house, or almost? */
export function onSteps(s: Structure, room: Room, x: number, z: number): boolean {
  const f = FOOTPRINTS[s.kind], hz = f.k === 'box' ? f.hz : 3, k = f.k === 'box' ? 1 : s.s, c = cos(s.yaw), n = sin(s.yaw), dx = x - s.x, dz = z - s.z, u = (dx * c - dz * n) / k / (f.k === 'box' ? s.s : 1), v = (dx * n + dz * c) / k;
  return Math.abs(u - room.door[0]) < 1.3 && v > -0.5 && v < hz + 4.2;
}
