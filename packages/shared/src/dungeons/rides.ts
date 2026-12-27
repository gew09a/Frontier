import { onSheet, sheetOf, trueX } from '../caves/under.ts';
import type { DungeonDef, RideDef } from './types.ts';

/**
 * A boat over the mere, a basket on a rope, a laundry line across a ward. Whoever is on one is where the time says he is, on both sides
 * alike: his keys do nothing, his eyes are his own. Nothing is told but who got on where and when it cast off.
 */
export interface WireRide { fixture: string; /** Server ms at which it casts off. */ from: number; /** Which of its places he has. */ seat: number }
export interface OnRide { x: number; y: number; z: number; yaw: number }

export const rideOf = (def: Pick<DungeonDef, 'fixtures'>, id: string): RideDef | undefined => def.fixtures.find((f) => f.id === id)?.rides;
/** Before it casts off he sits in it already. */
export const rideOver = (r: RideDef, w: WireRide, now: number): boolean => now >= w.from + r.seconds * 1000;
/** Slow off, slow in: this share of the time at either end. */
const EASE = 0.12;
const eased = (t: number): number => { const v = 1 / (1 - EASE); return t < EASE ? (v * t * t) / (2 * EASE) : t > 1 - EASE ? 1 - (v * (1 - t) * (1 - t)) / (2 * EASE) : v * (t - EASE / 2); };
/** `out` is overwritten. */
export function onRide(r: RideDef, w: WireRide, now: number, out: OnRide): OnRide {
  const { line } = r, len = (i: number): number => { const a = line[i]!, b = line[i + 1]!; return Math.hypot(trueX(b[0]) - trueX(a[0]), b[1] - a[1], b[2] - a[2]); };
  let whole = 0; for (let i = 0; i + 1 < line.length; i++) whole += len(i);
  // One behind the other: who sits further back comes along later, and is never before its beginning.
  let s = Math.max(0, whole * eased(Math.max(0, Math.min(1, (now - w.from) / (r.seconds * 1000)))) - w.seat * (r.apart ?? 0.9)), i = 0;
  while (i + 2 < line.length && s > len(i)) s -= len(i++);
  const a = line[i]!, b = line[i + 1]!, l = len(i), t = l > 0 ? Math.min(1, s / l) : 0, dx = trueX(b[0]) - trueX(a[0]), dz = b[1] - a[1];
  out.x = onSheet(trueX(a[0]) + dx * t, sheetOf((t < 0.5 ? a : b)[0])); out.z = a[1] + dz * t; out.y = a[2] + (b[2] - a[2]) * t; out.yaw = Math.atan2(dx, dz);
  return out;
}
