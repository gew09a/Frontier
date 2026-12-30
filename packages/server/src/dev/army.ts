import { AT_HOME, ENEMIES, contSlope, resolveCollisions, waterAt, type EnemyId } from '@frontier/shared';
import { landOf, muster, foeFor, wornBy } from '@frontier/shared/frontline';
import { joinFight } from '../sim/combat/threat.ts';
import { createEnemy, type EnemyEntity, type PlayerEntity } from '../sim/entities.ts';
import { addEntity, createSlot, removeEntity, type Zone } from '../sim/zone.ts';
import { warIn } from '../world/frontline/war/state.ts';

/**
 * An army before somebody, to see what hundreds at once are like (`/army 300`) and to measure what they cost (tests/bots/battle.ts). They stand in
 * squads as those of the war do: eight of them, two ranks, one who leads; the squads beside and behind each other over open ground. They belong to
 * no place and nobody replaces them. `come`: all of them have seen him, and nobody waits his turn.
 */
export const ARMY_MAX = 1200;
const SQUAD = 8, FILE_M = 1.9, RANK_M = 2.2, BESIDE_M = 13, BEHIND_M = 12;
/** The first rank stands so far off: out of earshot of whoever has called them. */
const AHEAD_M = 34;
/** Squads side by side; with more of them the front grows wider and deeper alike. */
const broad = (squads: number): number => Math.max(3, Math.min(13, Math.round(Math.sqrt(squads * 2.4))));

const called = new WeakMap<Zone, Set<EnemyEntity>>();
const OLD_HOST: readonly EnemyId[] = ['skirmisher', 'skirmisher', 'poacher', 'cutthroat', 'cultist', 'brute'];
/** Where a squad can stand: dry, and not on a wall. */
const holds = (x: number, z: number): boolean => contSlope(x, z, 2) < 0.9 && !waterAt(x, z);

export interface ArmyOrder { /** All of them go for whoever has called them. */ come?: boolean; /** Metres to the first rank. */ ahead?: number; /** Of the engine: 12 to 19. */ level?: number; tier?: 0 | 1 | 2 | 3; /** Entity ids of those they go for, shared out among them. */ foes?: readonly number[] }
/** `at`: where he stands and which way he looks. Those who find no ground to stand on do not come. */
export function callArmy(zone: Zone, at: { x: number; z: number; yaw: number }, n: number, o: ArmyOrder = {}): EnemyEntity[] {
  const many = Math.min(n, ARMY_MAX), squads = Math.ceil(many / SQUAD), across = broad(squads), tier = o.tier ?? 1, f = warIn(zone), land = f ? landOf(f.plan.nodes.reduce((a, b) => (Math.hypot(a.x - at.x, a.z - at.z) <= Math.hypot(b.x - at.x, b.z - at.z) ? a : b)).id) : null;
  const all: EnemyEntity[] = [], mine = called.get(zone) ?? new Set<EnemyEntity>(), sin = Math.sin(at.yaw), cos = Math.cos(at.yaw); called.set(zone, mine);
  for (let q = 0, left = many; left > 0; q++) {
    if (q > squads * 4) break;
    const row = Math.floor(q / across), along = (o.ahead ?? AHEAD_M) + row * BEHIND_M + (q % 3) * 1.6, side = ((q % across) - (across - 1) / 2) * BESIDE_M + (row % 2 ? BESIDE_M / 2 : 0), cx = at.x + sin * along + cos * side, cz = at.z + cos * along - sin * side;
    if (zone.land && !holds(cx, cz)) continue;
    const men = Math.min(SQUAD, left), kinds = muster(tier, men, men >= 4), camp = 900_000 + mine.size + q; left -= men;
    for (let i = 0; i < men; i++) {
      const file = ((i % 4) - 1.5) * FILE_M, rank = Math.floor(i / 4) * RANK_M, x = cx + cos * file + sin * rank, z = cz - sin * file + cos * rank;
      const id = (AT_HOME || !f ? OLD_HOST[(q + i) % OLD_HOST.length]! : foeFor(kinds[i]!, o.level ?? 13, ((q * 31 + i * 17) % 97) / 97, { land: 'shore', man: i })) as EnemyId, def = ENEMIES[id], p = resolveCollisions(zone.collision, x, z, def.radius), level = o.level ?? (AT_HOME ? def.level : 13);
      const slot = createSlot({ enemy: id, x: p.x, z: p.z, level, roam: 1.2, ...(land && f ? { worn: wornBy(f.plan, land, id, tier) } : {}), ...({ camp }) });
      const e = createEnemy(zone.nextId(), def, level, p.x, p.z, at.yaw + Math.PI, 1.2, slot, zone.collision);
      addEntity(zone, e); mine.add(e); all.push(e);
    }
  }
  if (o.come && o.foes?.length) all.forEach((e, i) => sendAt(zone, e, o.foes![i % o.foes!.length]!));
  return all;
}
/** From now on this one is after that one, and does not go home for it: his home comes along. */
export function sendAt(zone: Zone, e: EnemyEntity, playerId: number): void {
  const p = zone.players.get(playerId); if (!p) return;
  e.home.x = p.move.x; e.home.z = p.move.z;
  joinFight(zone, e, playerId, (e.id % 13) * 60);
}
/** Those still about. */
export function armyOf(zone: Zone): EnemyEntity[] { const s = called.get(zone); if (!s) return []; for (const e of s) if (e.state === 'dead' || !zone.enemies.has(e.id)) s.delete(e); return [...s]; }
export function dismissArmy(zone: Zone): number { const all = armyOf(zone); for (const e of all) removeEntity(zone, e.id); called.delete(zone); return all.length; }

/** `/army 300`, `/army 300 come`, `/army away`. */
export function armyCommand(zone: Zone, p: PlayerEntity, n: number, how: 'stand' | 'come' | 'away' = 'stand'): string {
  if (how === 'away' || n < 1) return `${dismissArmy(zone)} have gone home.`;
  if (zone.dungeon) return 'Not between walls: out in the open.';
  const free = ARMY_MAX - armyOf(zone).length, came = callArmy(zone, { x: p.move.x, z: p.move.z, yaw: p.move.yaw }, Math.min(n, free), { come: how === 'come', foes: [p.id] });
  return came.length === n ? `${n} of them, in squads of ${SQUAD}. /army away, and they are gone.` : `${came.length} of ${n}: ${free < n ? `more than ${ARMY_MAX} are not to be had` : 'there is no ground here for more to stand on'}.`;
}
