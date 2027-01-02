import { fellOutThere } from './frontline/deep/trip.ts';
import { BOSS_CAMP, NODES, killNodeXp, nodeAt } from '@frontier/shared';
import type { EnemyEntity, PlayerEntity } from '../sim/entities.ts';
import type { SpawnSlot, Zone } from '../sim/zone.ts';
import { giveNodeXp } from './growth.ts';
import { creditKill, dropCrate } from './questLog.ts';
import { onGuestDied } from './guests.ts';
import { pushSiege } from './siege.ts';
import { siegeAt } from './siegeState.ts';
import { creditFindKill } from './finds/meet.ts';
import { creditTales } from './vale/tales.ts';
import { countDeed } from './settlements/towns.ts';
import { creditWork } from './settlements/work.ts';
import { onRaiderDied } from './settlements/raid.ts';
import { onHostDied } from './war/run.ts';
import { frontFell } from './frontline/settle.ts';
import { onGarrisonLoss } from './strongholds.ts';

const KILLS = { normal: 'kill', elite: 'elite', champion: 'champion', boss: 'boss' } as const;

/** Combat reports here; the living world draws its conclusions. No-ops in the sandbox. */

/** `slot` is the spawn it came from (already free again), `earners` everyone with a share in the kill. */
export function onEnemyDied(zone: Zone, e: EnemyEntity, slot: SpawnSlot | null, earners: readonly PlayerEntity[]): void {
  for (const p of earners) creditTales(zone, p, e);
  creditFindKill(zone, e, earners);
  zone.dungeon?.died(e, earners);
  // What somebody calls up in the middle of a fight is part of him.
  if (e.summoner === null) for (const p of earners) { countDeed(zone, p, KILLS[e.def.rank], e.move, e.level); creditWork(zone, p, e); }
  onRaiderDied(zone, e, earners);
  onHostDied(zone, e, slot, earners);
  if (zone.front) frontFell(zone, e, slot, earners);
  const w = zone.living;
  if (!w) return;
  const where = nodeAt(e.move.x, e.move.z);
  if (earners.length > 0) {
    w.store.count('kills', where, e.def.rank);
    if (e.def.rank === 'champion' || e.def.rank === 'boss') w.store.count('boss_kills', where, e.def.id);
    if (where) giveNodeXp(w, where, killNodeXp(e.def.rank, e.level), earners[0]);
    for (const p of earners) creditKill(p, e);
    const siege = where ? siegeAt(w, where) : undefined;
    // What a champion calls up in the middle of a fight is part of him, not one more soldier less.
    if (siege && e.summoner === null) pushSiege(w, siege, slot?.spawn.camp === BOSS_CAMP ? 'boss' : e.def.rank === 'normal' ? 'kill' : e.def.rank === 'elite' ? 'elite' : 'champion', earners);
  }
  onGuestDied(w, e, slot, earners);
  if (slot) onGarrisonLoss(w, e, slot);
}

/** The fight is over and it still stands. */
export function onEnemyGaveUp(zone: Zone, e: EnemyEntity): void {
  zone.dungeon?.gaveUp(e);
  if (e.victorious && e.def.rank !== 'normal') zone.living?.store.count('fights_lost', nodeAt(e.home.x, e.home.z), e.def.rank);
}

export function onPlayerDied(zone: Zone, p: PlayerEntity): void {
  dropCrate(p); if (zone.front) fellOutThere(zone, p);
  zone.living?.store.count('deaths', nodeAt(p.move.x, p.move.z));
}

export const isAiGround = (zone: Zone, x: number, z: number): boolean => {
  const id = zone.living ? nodeAt(x, z) : null;
  return id !== null && zone.living!.states[id].owner === 'ai' && Math.hypot(x - NODES[id].x, z - NODES[id].z) < NODES[id].radius;
};
