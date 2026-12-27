import { STEP_UP } from '../constants.ts';
import { contHeight, contRoadDistance } from '../continent/index.ts';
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
/** Would the steps before this door lie across the middle of a road of the land? Where the ground falls from the house to the street they are three metres long and as high as a man (homes.ts), and a wall to everybody who goes by. Such a house keeps its door shut. */
export function stepsOnRoad(s: Structure, room: Room): boolean {
  const f = FOOTPRINTS[s.kind]; if (f.k !== 'box' || contRoadDistance(s.x, s.z) > 14) return false;
  const c = cos(s.yaw), n = sin(s.yaw), at = (u: number, v: number): { x: number; z: number } => ({ x: s.x + u * s.s * c + v * n, z: s.z - u * s.s * n + v * c }), up = (u: number, v: number): number => { const q = at(u, v); return contHeight(q.x, q.z); };
  let floor = -Infinity; for (const [x0, x1, z0, z1] of room.floor) for (let i = 0; i <= 4; i++) for (let j = 0; j <= 4; j++) floor = Math.max(floor, up(x0 + ((x1 - x0) * i) / 4, z0 + ((z1 - z0) * j) / 4));
  for (let v = 0.35; v < 3.6; v += 0.25) for (const u of [-0.8, 0, 0.8]) { const q = at(room.door[0] + u / s.s, f.hz + v); if (contRoadDistance(q.x, q.z) < -1.8 && floor - (v - 0.35) * 0.63 - contHeight(q.x, q.z) > STEP_UP) return true; }
  return false;
}
