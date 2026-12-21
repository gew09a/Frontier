import { selectTarget } from '@frontier/shared';
import { addThreatTo } from '../combat/threat.ts';
import { canSee, distance, edgeDistance, livingPlayer } from '../combat/rules.ts';
import type { EnemyEntity, Entity, PlayerEntity } from '../entities.ts';
import { emitAt, type Zone } from '../zone.ts';

/** Close enough that a challenger pulls at the lower melee threshold. */
const MELEE_REACH = 3.5;
/** Calm enemies look around every few ticks, not every tick; ids stagger them. */
const LOOK_EVERY_TICKS = 3;
/** Helpless for this long (target unreachable) and the enemy gives up. */
const GIVE_UP_MS = 6000;

const near: Entity[] = [];

/** Proximity pull: the closest visible player inside the aggro radius. */
export function lookForPrey(zone: Zone, e: EnemyEntity): void {
  if (zone.players.size === 0 || (zone.tick + e.id) % LOOK_EVERY_TICKS !== 0) return;
  let best: PlayerEntity | null = null, bestD = Infinity;
  for (const o of zone.grid.query(e.move.x, e.move.z, e.def.aggroRadius, near)) {
    // Freshly risen players are left alone until they start something.
    if (o.kind !== 'player' || o.state === 'dead' || o.mods.taken <= 0) continue;
    const d = distance(e, o);
    if (d < bestD && canSee(zone, e, o)) { best = o; bestD = d; }
  }
  if (best) addThreatTo(zone, e, best.id, 1);
}

/**
 * Who to fight this tick, or null when the fight is over: everyone dead or gone, too far from
 * home, or nobody reachable.
 */
export function currentFoe(zone: Zone, e: EnemyEntity): PlayerEntity | null {
  const id = selectTarget(
    e.threat, zone.now,
    (pid) => livingPlayer(zone, pid) !== null,
    (pid) => edgeDistance(e, zone.players.get(pid)!) <= MELEE_REACH,
  );
  if (id === null) return null;
  if (Math.hypot(e.move.x - e.home.x, e.move.z - e.home.z) > e.def.leashRadius) return null;
  if (e.summoner === null && zone.now - e.ai.usefulAt > GIVE_UP_MS) return null;
  if (e.target !== id) {
    e.target = id;
    emitAt(zone, { e: 'aggro', id: e.id, target: id }, e.move.x, e.move.z);
  }
  return zone.players.get(id)!;
}
