import { getsUp, isUnder, type CollisionWorld } from '@frontier/shared';
import { getMoveSpeed, type EnemyEntity, type PlayerEntity } from '../entities.ts';
import { inTown } from '../safe.ts';
import { girth, terrain, type Zone } from '../zone.ts';
import { isClear } from './steering.ts';

/**
 * steering.ts looks a step and a half ahead, and that is enough for a tree or a fence post. Behind a
 * fallen trunk with a rock at its end, or in a room whose door is on the other side, it paces up and
 * down. Whoever has not come closer for a while therefore stops and thinks once: a search over a
 * small grid, and then along the corners it found.
 */
interface Spot { x: number; z: number }
interface Thought { best: number; bestAt: number; seenAt: number; /** Where the prey stood when it last thought about it. */ foe: Spot; way: Spot[]; next: number; /** The next search makes do with less room. */ tight: boolean; patient: boolean; /** The last search has found no way there. */ none: boolean; /** When it last got on. */ goesAt: number }

/** Not a step closer for this long, and it looks for another way. */
const PUZZLED_MS = 800;
/** Pause between two searches of the same enemy: with a way, and after finding none. */
const AGAIN_MS = 700, NO_WAY_MS = 4000;
const CELL = 0.5;
/** How far from itself it looks, metres, and how many spots it tries at most. One search per tick and zone. */
const FAR = 12, MOST = 700;
/** Where it is the land that keeps it away it looks twice as far and with longer steps: the way round a rock is longer than the way round a cart. */
const HILL_CELL = 1, HILL_MOST = 1500;
/** Nobody runs round a hill longer than this without coming closer. */
const ROUND_MS = 9000;
/** Held up for so long on a way it has found, it drops it. */
const HELD_MS = 700;
/** It wants ground that holds with a little to spare: a tenth less steep than would do. */
const EASE = 0.9;
/** Room it likes to have on each side, and what it makes do with between a box and a wall: shoulders first. */
const SPARE = 0.12, SHOULDER = 0.72;

const thoughts = new WeakMap<EnemyEntity, Thought>(), searched = new WeakMap<Zone, number>();
const side = Math.ceil(FAR / CELL) * 2 + 1, mid = (side - 1) / 2;
const cost = new Float32Array(side * side), from = new Int32Array(side * side), free = new Int8Array(side * side);

function walkable(zone: Zone, land: CollisionWorld, a: Spot, b: Spot, r: number): boolean {
  const d = Math.hypot(b.x - a.x, b.z - a.z), n = Math.ceil(d / 0.35);
  for (let i = 1; i <= n; i++) if (!isClear(zone.collision, a.x + ((b.x - a.x) * i) / n, a.z + ((b.z - a.z) * i) / n, r)) return false;
  // The land as well: a wall is one, whether somebody has built it or not.
  return getsUp(land, a.x, a.z, b.x, b.z, EASE);
}

/** The corners on the way to somewhere from which it can reach `to`, or null. Exported for its test. */
export function wayRound(zone: Zone, at: Spot, to: Spot, r: number, reach: number, land: CollisionWorld = zone.scramble, cell = CELL, most = MOST): Spot[] | null {
  cost.fill(Infinity); free.fill(0);
  const x = (i: number): number => at.x + ((i % side) - mid) * cell, z = (i: number): number => at.z + (Math.floor(i / side) - mid) * cell;
  const start = mid * side + mid, open: { i: number; f: number }[] = [{ i: start, f: 0 }];
  cost[start] = 0; from[start] = -1; free[start] = 1;
  let end = -1;
  for (let tried = 0; open.length && tried < most; tried++) {
    // A heap would be quicker; with a few hundred spots a list that is kept in order does.
    const { i } = open.pop()!, c = cost[i]!, cx = i % side, cz = Math.floor(i / side);
    if (free[i] === 2) continue;
    free[i] = 2;
    if (Math.hypot(x(i) - to.x, z(i) - to.z) <= reach) { end = i; break; }
    for (let k = 0; k < 9; k++) {
      const dx = (k % 3) - 1, dz = Math.floor(k / 3) - 1, nx = cx + dx, nz = cz + dz;
      if ((dx === 0 && dz === 0) || nx < 0 || nz < 0 || nx >= side || nz >= side) continue;
      const j = nz * side + nx, g = c + (dx && dz ? 1.41 : 1);
      if (free[j] === 2 || free[j] === -1 || g >= cost[j]!) continue;
      if (free[j] === 0) { if (!isClear(zone.collision, x(j), z(j), r)) { free[j] = -1; continue; } free[j] = 1; }
      if (!getsUp(land, x(i), z(i), x(j), z(j), EASE)) continue;
      cost[j] = g; from[j] = i;
      const f = g + (Math.hypot(x(j) - to.x, z(j) - to.z) / cell) * 1.1;
      let lo = 0, hi = open.length;
      while (lo < hi) { const m = (lo + hi) >> 1; if (open[m]!.f > f) lo = m + 1; else hi = m; }
      open.splice(lo, 0, { i: j, f });
    }
  }
  if (end < 0) return null;
  const all: Spot[] = [];
  for (let i = end; i !== -1; i = from[i]!) all.unshift({ x: x(i), z: z(i) });
  // Only the corners: from each one straight to the farthest that can be seen from it.
  const way: Spot[] = [];
  for (let i = 0; i < all.length - 1;) { let j = all.length - 1; while (j > i + 1 && !walkable(zone, land, all[i]!, all[j]!, r)) j--; way.push(all[j]!); i = j; }
  return way;
}

/** It has looked for a way to its prey a moment ago and found none: up there somebody stands on a rock. */
export const atWallsEnd = (zone: Zone, e: EnemyEntity): boolean => { const t = thoughts.get(e); return t !== undefined && t.none && zone.now - t.seenAt < 1000; };

/** Where to walk next to get at somebody it cannot get at straight, or null: as the crow flies. */
export function roundabout(zone: Zone, e: EnemyEntity, foe: PlayerEntity): Spot | null {
  // In a cave there is a sheet of ways (caveWay.ts).
  if (zone.dungeon || isUnder(e.move.x) || isUnder(foe.move.x) || inTown(zone, foe.move.x, foe.move.z)) return null;
  const d = Math.hypot(foe.move.x - e.move.x, foe.move.z - e.move.z);
  let t = thoughts.get(e);
  // A new hunt, or the prey is somewhere else by now.
  if (!t || zone.now - t.seenAt > 400) thoughts.set(e, (t = { best: d, bestAt: zone.now, seenAt: zone.now, foe: { x: foe.move.x, z: foe.move.z }, way: [], next: 0, tight: false, patient: false, none: false, goesAt: zone.now }));
  t.seenAt = zone.now;
  const moved = Math.hypot(foe.move.x - t.foe.x, foe.move.z - t.foe.z) > 2;
  if (d < t.best - 0.2 || (moved && !t.way.length)) { t.best = d; t.bestAt = zone.now; t.foe = { x: foe.move.x, z: foe.move.z }; if (t.none && moved && walkable(zone, terrain(zone, e), e.move, foe.move, girth(zone, e))) t.none = false; if (!t.way.length) return null; }
  while (t.way[0] && Math.hypot(t.way[0].x - e.move.x, t.way[0].z - e.move.z) < 0.45) t.way.shift();
  // On its way and not getting on: then that was no way, whatever it looked like, and it does not look for the same one again at once.
  if (!t.way.length || e.spd > 0.6) t.goesAt = zone.now;
  else if (zone.now - t.goesAt > HELD_MS) { t.way = []; t.none = true; t.next = zone.now + NO_WAY_MS; e.ai.usefulAt = Math.min(e.ai.usefulAt, zone.now); return null; }
  if (t.way.length && !moved) return t.way[0]!;
  const puzzled = zone.now - t.bestAt > PUZZLED_MS || t.way.length > 0;
  if (!puzzled || zone.now < t.next || searched.get(zone) === zone.now) return t.way[0] ?? null;
  searched.set(zone, zone.now);
  t.foe = { x: foe.move.x, z: foe.move.z }; t.best = d; t.bestAt = zone.now;
  t.way = [];
  // Nothing in the way: then it is not the way that keeps it from coming.
  const g = girth(zone, e), land = terrain(zone, e);
  if (walkable(zone, land, e.move, foe.move, g + SPARE)) { t.next = zone.now + AGAIN_MS; t.none = false; return null; }
  const near = Math.max(1.1, Math.min(2.2, e.def.preferredRange)), hill = !getsUp(land, e.move.x, e.move.z, foe.move.x, foe.move.z);
  const way = wayRound(zone, e.move, foe.move, t.tight ? g * SHOULDER : g + SPARE, near, land) ?? (hill && t.tight ? wayRound(zone, e.move, foe.move, g * SHOULDER, near, land, HILL_CELL, HILL_MOST) : null);
  // With room to spare first, and in the next breath with none.
  t.next = zone.now + (way ? AGAIN_MS : t.tight ? NO_WAY_MS : 0); t.none = !way && hill && t.tight; t.tight = !way && !t.tight;
  if (!way) { if (t.tight) t.bestAt = zone.now - PUZZLED_MS - 1; return null; }
  // Going round is getting somewhere, for as long as it takes, but only once: whoever has been led about all the same gives up like everybody else.
  if (!t.patient) { t.patient = true; let long = 0, was: Spot = e.move; for (const q of way) { long += Math.hypot(q.x - was.x, q.z - was.z); was = q; } e.ai.usefulAt = zone.now + Math.min(ROUND_MS, (long / Math.max(1, getMoveSpeed(e))) * 1000); }
  t.way = way;
  return t.way[0] ?? null;
}
