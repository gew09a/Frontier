import { cos, hypot, sin } from '../exact.ts';
import { FOOTPRINTS, type Structure, type StructureKind } from '../frontier/layout.ts';
import { BASE, ROUND } from './base.ts';
import { reachOf } from './clear.ts';
import { isHouse } from './roads.ts';
import { STANDS } from './stand.ts';

/**
 * How a thing stands on ground that is not level: how high its middle, and by how much it rises per metre to its right and
 * to its front. Posts stay upright and feet stay on the ground; a fence runs down a bank as the bank does, and nothing
 * hangs in the air at one end. Houses and whatever is built with a level have a yard levelled for them instead (they get 0, 0).
 */
export interface Stand { readonly y: number; readonly right: number; readonly front: number; /** It turns with the hill as one piece, instead of going along with it. */ readonly stiff?: boolean }
/** What has grown somewhere: its foot goes along with the ground, as with every tree, and only its trunk is upright (client env/lie.ts). */
/** Deep in the ground, because one goes through them or a wall hangs on them: they have a footing of their own (client kit/city/bits.ts), and `gateSeat` says how high they are. */
export const PIERS: ReadonlySet<string> = new Set<StructureKind>(['stone_gate', 'palisade_gate', 'great_gate', 'tolbooth', 'round_tower', 'watchtower']);
export const GROWN = { test: (kind: string): boolean => STANDS[kind as StructureKind] === 'grown' };
/** Upright whatever the hill does. */
export const isLevel = (kind: string): boolean => STANDS[kind as StructureKind] === 'level';
/** Comes in rows and goes over anything; what somebody has set down would slide away from a steeper hill than this. */
const ROWS_MOST = 0.9, FLAT_MOST = 0.6, SLIDES = 0.45;
const ROW = /wall|fence|hedge|palisade|barricade|stakes|_rail|hurdle|wattle|red_thread|ours_(bank|baskets|wagon|abatis|pale|sacks|stores|spikes)/;
export const isRow = (kind: string): boolean => ROW.test(kind);
/** How it stands on this land, by the one table there is (stand.ts). `stiff`: turned as a whole, not skewed. */
export function leanOf(s: Pick<Structure, 'kind' | 'x' | 'z' | 'yaw' | 's'>, land: (x: number, z: number) => number, reach: readonly [number, number, number, number] = reachOf(s.kind)): Stand {
  const how = STANDS[s.kind]; if (how === 'level') return { y: isHouse(s.kind) ? land(s.x, s.z) : PIERS.has(s.kind) ? gateSeat(s.kind, s.x, s.z, s.yaw, land).y : levelSeat(s, land).y, right: 0, front: 0 };
  if (how === 'grown') return { y: land(s.x, s.z), right: 0, front: 0 };
  const f = FOOTPRINTS[s.kind]?.k, k = f === 'box' ? 1 : s.s, u0 = reach[0] * s.s * 0.85, u1 = reach[1] * s.s * 0.85, v0 = reach[2] * k * 0.85, v1 = reach[3] * k * 0.85, l = leanAt(s.x, s.z, s.yaw, u0, u1, v0, v1, how === 'lies' ? SLIDES : ROW.test(s.kind) ? ROWS_MOST : FLAT_MOST, land, how === 'lies' ? 0.29 : 0.28);
  return how === 'lies' ? { ...l, stiff: true } : l;
}
/** So much of a base one sees on the lower side. What is left of the hill goes in on the upper one. */
export const SHOWS_M = 0.4;
/** Wider than this it is a building: it goes by the ground at its middle, and may show more of its base. One steps over the threshold of a gate, not over its base. */
const WIDE_M = 7;
/** The floor of what stands level, and how far its base reaches down from there. */
export function levelSeat(s: Pick<Structure, 'kind' | 'x' | 'z' | 'yaw' | 's'>, land: (x: number, z: number) => number): { y: number; foot: number; /** From the highest ground under it to the lowest. */ fall: number } {
  const b = BASE[s.kind], mid = land(s.x, s.z); if (!b) return { y: mid, foot: 0, fall: 0 };
  const f = FOOTPRINTS[s.kind].k, kx = f === 'gate' ? 1 : s.s, kz = f === 'circle' || f === 'none' ? s.s : 1, x0 = b[0] * kx, x1 = b[1] * kx, z0 = b[2] * kz, z1 = b[3] * kz, cx = (x0 + x1) / 2, cz = (z0 + z1) / 2, hx = (x1 - x0) / 2, hz = (z1 - z0) / 2, c = cos(s.yaw), n = sin(s.yaw);
  const nx = Math.max(1, Math.min(5, Math.round(hx / 0.8))), nz = Math.max(1, Math.min(5, Math.round(hz / 0.8))); let low = mid, high = mid;
  for (let i = -nx; i <= nx; i++) for (let k = -nz; k <= nz; k++) {
    // Round things have no corners.
    let u = i / nx, v = k / nz; const r = hypot(u, v); if (ROUND.has(s.kind) && r > 1) { u /= r; v /= r; } u = cx + u * hx; v = cz + v * hz;
    const y = land(s.x + u * c + v * n, s.z - u * n + v * c); if (y < low) low = y; if (y > high) high = y;
  }
  const y = Math.max(hx, hz) * 2 > WIDE_M ? Math.min(high, low + 0.85, Math.max(low + 0.13, mid - 0.25)) : Math.min(f === 'gate' ? mid : high, low + SHOWS_M) + 0.01;
  return { y, foot: y - low, fall: high - low };
}
/** By how much the floor of it is higher than the ground at its middle: for feet, which count from there. */
export const restOf = (land: (x: number, z: number) => number) => (s: Structure): number => (isHouse(s.kind) ? 0 : leanOf(s, land).y - land(s.x, s.z));
export function leanAt(x: number, z: number, yaw: number, u0: number, u1: number, v0: number, v1: number, most: number, land: (x: number, z: number) => number, /** So far it may go into the ground for that. */ into = 0.28): Stand {
  const c = cos(yaw), n = sin(yaw), at = (u: number, v: number): number => land(x + u * c + v * n, z - u * n + v * c), hold = (v: number): number => Math.max(-most, Math.min(most, v)), y = land(x, z);
  const right = u1 - u0 < 0.5 ? 0 : hold((at(u1, 0) - at(u0, 0)) / (u1 - u0)), front = v1 - v0 < 0.5 ? 0 : hold((at(0, v1) - at(0, v0)) / (v1 - v0));
  // Down until no corner of it hangs; the earth comes up at the others, and hides less than a hand of it.
  let low = 0; for (const u of [u0, 0, u1]) for (const v of [v0, 0, v1]) low = Math.min(low, at(u, v) - y - u * right - v * front);
  return { y: y + Math.max(low, -into), right, front };
}
/** So deep the piers under a gate go. */
const PIER_M = 3.9;
/**
 * A gate across a slope: nobody can hang doors in an opening that leans, so it is level, on two piers, and the hill rises beside it.
 * As high as the way is in the middle, and a little lower where the doors would hang in the air on one side.
 */
export function gateSeat(kind: Structure['kind'], x: number, z: number, yaw: number, land: (x: number, z: number) => number): { y: number; foot: number } {
  const f = FOOTPRINTS[kind];
  // A tower in the wall is round, and has no doors that could hang in the air.
  if (f.k === 'circle') { const mid = land(x, z); let low = mid; for (let i = 0; i < 10; i++) low = Math.min(low, land(x + sin(i * 0.628) * f.r * 1.1, z + cos(i * 0.628) * f.r * 1.1)); const y = Math.min(low + PIER_M, Math.max(mid - 0.3, low + 0.1)); return { y, foot: y - low }; }
  if (f.k !== 'gate') return { y: land(x, z), foot: 0 };
  const c = cos(yaw), n = sin(yaw), at = (u: number, v: number): number => land(x + u * c + v * n, z - u * n + v * c), mid = at(0, 0), door = Math.min(at(f.open, 0), at(-f.open, 0));
  let low = mid; for (const u of [f.open, f.hx]) for (const v of [-f.hz, f.hz]) low = Math.min(low, at(u, v), at(-u, v));
  const y = Math.min(low + PIER_M, mid - Math.min(0.5, Math.max(0, mid - door) * 0.4)); return { y, foot: y - low };
}
