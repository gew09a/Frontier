import { TICK_MS, type Errand } from '@frontier/shared';
import type { NpcEntity, PlayerEntity } from '../../sim/entities.ts';
import type { Zone } from '../../sim/zone.ts';
import type { Streets } from './streets.ts';

/**
 * Somebody who has places to go: in Larkwell (world/vale/day.ts) and in every town of the continent (world/realm/day.ts).
 * Here is how he gets there, through doors and along streets, and how two of them stop for a word.
 */
type Spot = { x: number; z: number };
export interface Walker {
  e: NpcEntity; /** m/s. */ pace: number;
  /** Where to, by way of these. */ to: Spot | null; via: Spot[];
  /** What he is there for, or on his way to. */ at: Errand | null; until: number;
  best: number; bestAt: number;
  /** Has just had a word with somebody: not with the next one at once. */ met: number;
}
export const newWalker = (e: NpcEntity, pace: number, until = 0): Walker => ({ e, pace, to: null, via: [], at: null, until, best: Infinity, bestAt: 0, met: 0 });

const STUCK_MS = 7500, SQUEEZE_M = 7;
/** Two who pass each other this close stop for so long, and not again for a while. */
const MEETS_M = 2.1, MEETS_MS = 5200, MEETS_AGAIN_MS = 45_000;

export const turnTo = (e: NpcEntity, yaw: number, rate: number): void => { const d = Math.atan2(Math.sin(yaw - e.move.yaw), Math.cos(yaw - e.move.yaw)); e.move.yaw += Math.max(-rate, Math.min(rate, d)); };
export function whoIsBy(zone: Zone, e: NpcEntity, m: number): PlayerEntity | null {
  let best: PlayerEntity | null = null, d = m;
  for (const p of zone.players.values()) { const k = Math.hypot(p.move.x - e.move.x, p.move.z - e.move.z); if (k < d && p.state !== 'dead') { best = p; d = k; } }
  return best;
}

/** Out through the door one is behind, along the street, and in through the next. */
export function setOut(w: Walker, now: number, to: Errand): void {
  w.via = [...(w.at?.via ? [...w.at.via].reverse() : []), ...(to.via ?? [])];
  w.at = to; w.to = { x: to.x, z: to.z }; w.best = Infinity; w.bestAt = now; w.e.doing = null;
}
/** Still on the way out of the house one was in: two points of it, then the street. */
const leaving = (w: Walker): boolean => w.via.length > (w.at?.via?.length ?? 0);
/** In mid-sentence with somebody he met. */
export const talking = (w: Walker, now: number): boolean => w.to !== null && now < w.met;

/** One tick of the way. 'there' and 'stuck' end it; between the doors of a house in a straight line, through the streets as the streets go. */
export function stride(zone: Zone, w: Walker, streets: Streets): 'on' | 'there' | 'stuck' {
  const { e } = w, to = w.via[0] ?? w.to!, d = Math.hypot(to.x - e.move.x, to.z - e.move.z), step = (w.pace * TICK_MS) / 1000;
  if (e.doing) e.doing = null;
  if (d < w.best - 0.1) { w.best = d; w.bestAt = zone.now; }
  if (d <= Math.max(step, 0.25)) { if (w.via.length === 0) { e.move.y = zone.collision.height(e.move.x, e.move.z); return 'there'; } w.via.shift(); w.best = Infinity; w.bestAt = zone.now; return 'on'; }
  if (zone.now - w.bestAt > STUCK_MS) return 'stuck';
  const { x, z } = e.move, house = leaving(w) || (w.at?.via !== undefined && w.via.length < w.at.via.length), // Whoever got himself into a pocket squeezes out of it the shortest way, bench or no bench.
    next = house ? to : streets.next(x, z, to.x, to.z) ?? streets.exit(x, z, to.x, to.z, SQUEEZE_M), aim = next ?? to, l = Math.hypot(aim.x - x, aim.z - z) || 1;
  if (!next) return 'stuck';
  advance(zone, w, (aim.x - x) / l, (aim.z - z) / l);
  return 'on';
}
/**
 * How high the ground is under somebody who walks through a town. Nobody is told: people on the ground are sent without a height and every browser puts them on its own. So it is
 * asked twice a second and not at every step: with twenty people about that question alone was a quarter of all the server did for somebody who stood on the square.
 */
const GROUND_TICKS = 10;
export function footing(zone: Zone, e: NpcEntity): void { if ((zone.tick + e.id) % GROUND_TICKS === 0) e.move.y = zone.collision.height(e.move.x, e.move.z); }
export function advance(zone: Zone, w: Pick<Walker, 'e' | 'pace'>, dx: number, dz: number): void {
  const { e } = w, step = (w.pace * TICK_MS) / 1000;
  if (dx === 0 && dz === 0) { e.spd = 0; return; }
  e.move.x += dx * step; e.move.z += dz * step; e.spd = w.pace;
  footing(zone, e);
  turnTo(e, Math.atan2(dx, dz), 0.3);
}

/** Two whose ways cross stop for a word, face to face. Only out in the street: nobody blocks a door. */
export function meet(now: number, walkers: readonly Walker[]): void {
  const afoot = walkers.filter((w) => w.to && w.via.length <= (w.at?.via?.length ?? 0) && now > w.met + MEETS_AGAIN_MS && w.e.spd > 0);
  for (const [i, a] of afoot.entries()) for (const b of afoot.slice(i + 1)) {
    const d = Math.hypot(a.e.move.x - b.e.move.x, a.e.move.z - b.e.move.z);
    if (d > MEETS_M || d < 0.5 || a.met > now || b.met > now) continue;
    for (const [w, o] of [[a, b], [b, a]] as const) { w.met = now + MEETS_MS; w.e.move.yaw = Math.atan2(o.e.move.x - w.e.move.x, o.e.move.z - w.e.move.z); w.e.spd = 0; w.e.doing = 'talk'; }
  }
}

/** One of the errands nobody else is on, the likelier the better the hour suits it; null: all of them are taken, or none of them suits at all. */
export function pickErrand(all: readonly Errand[], walkers: readonly Walker[], often: (q: Errand) => number, dice: () => number): Errand | null {
  const taken = new Set(walkers.map((o) => o.at)); let sum = 0;
  for (const q of all) if (!taken.has(q)) sum += often(q);
  // Not even the first of them: a place nobody knows the way to yet would be looked for on the spot, all over town.
  if (sum <= 0) return null;
  let roll = dice() * sum, last: Errand | null = null;
  for (const q of all) { const k = taken.has(q) ? 0 : often(q); if (k > 0 && (roll -= k) <= 0) return q; if (k > 0) last = q; }
  return last;
}
